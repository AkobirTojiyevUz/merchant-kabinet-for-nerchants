import { HttpResponse } from 'msw';
import type { Agent, Bank, NewAgent } from '@/features/partners/types';
import { LATIN_LOGIN, REGIONS } from '@/shared/types/domain';
import { db, nextId, openApproval, writeAudit } from '../db';
import { textField } from '../http';
import { fail, secured } from '../http';
import { say } from '../http';

const digits = (value: string | undefined) => (value ?? '').replace(/\D/g, '');
const isUzPhone = (phone: string) => /^998\d{9}$/.test(phone);

const INVALID = { ru: 'Проверьте поля формы', uz: 'Forma maydonlarini tekshiring' };

async function countBranches(file: File) {
  if (!file.name.toLowerCase().endsWith('.csv')) return Math.max(1, Math.round(file.size / 1024));
  const rows = (await file.text()).split(/\r?\n/).filter((line) => line.trim());
  return Math.max(0, rows.length - 1);
}

const findAgent = (id: string) => db.agents.find((a) => a.id === id);
const activeLead = (id: string | undefined) => {
  const lead = id ? findAgent(id) : undefined;
  return lead?.role === 'lead' && lead.status === 'active' ? lead : undefined;
};
const groupOf = (lead: Agent) => db.agents.filter((a) => a.leadId === lead.id && a.status === 'active');

const bankPending = (bank: Bank) =>
  db.approvals.some(
    (a) =>
      (a.payload.kind === 'bank_block' || a.payload.kind === 'bank_unblock') && a.payload.bankId === bank.id,
  );

export const partnerHandlers = [
  secured.get('/agents', 'partners.manage', () => HttpResponse.json(db.agents)),

  secured.post('/agents', 'partners.manage', async ({ request, user: { actor } }) => {
    const body = (await request.json()) as NewAgent;
    const phone = digits(body.phone);
    const login = (body.login ?? '').trim().toLowerCase();
    const lead = body.role === 'agent' ? activeLead(body.leadId) : undefined;
    if (
      !body.name?.trim() ||
      !isUzPhone(phone) ||
      !LATIN_LOGIN.test(login) ||
      !REGIONS.includes(body.region) ||
      (body.role !== 'lead' && !lead)
    ) {
      return fail(422, 'validation', say(request, INVALID));
    }
    if (db.agents.some((a) => a.login === login)) {
      return fail(409, 'login_taken', say(request, { ru: 'Логин уже занят', uz: 'Login band' }));
    }
    if (db.agents.some((a) => a.phone === phone)) {
      return fail(
        409,
        'phone_taken',
        say(request, {
          ru: 'Агент с таким телефоном уже есть',
          uz: 'Bu telefon raqamli agent allaqachon bor',
        }),
      );
    }
    const agent: Agent = {
      id: nextId('ag'),
      name: body.name.trim(),
      login,
      phone,
      role: body.role,
      region: body.region,
      leadId: lead?.id ?? null,
      manager: body.role === 'lead' ? actor.name : null,
      links: 0,
      merchants: 0,
      status: 'active',
    };
    db.agents.push(agent);
    writeAudit(actor, 'agent_created', agent.name);
    return HttpResponse.json(agent, { status: 201 });
  }),

  secured.patch<{ id: string }>(
    '/agents/:id',
    'partners.manage',
    async ({ params, request, user: { actor } }) => {
      const agent = findAgent(params.id);
      if (!agent) return fail(404, 'not_found', 'Agent not found');
      const { status } = (await request.json()) as Pick<Agent, 'status'>;
      if (status === 'blocked' && agent.role === 'lead' && groupOf(agent).length) {
        return fail(
          409,
          'group_not_empty',
          say(request, {
            ru: 'Сначала переведите агентов этой группы к другому руководителю',
            uz: 'Avval bu guruh agentlarini boshqa rahbarga o‘tkazing',
          }),
        );
      }
      agent.status = status;
      writeAudit(actor, status === 'blocked' ? 'agent_blocked' : 'agent_unblocked', agent.name);
      return HttpResponse.json(agent);
    },
  ),

  secured.put<{ id: string }>(
    '/agents/:id/lead',
    'partners.manage',
    async ({ params, request, user: { actor } }) => {
      const agent = findAgent(params.id);
      if (!agent || agent.role !== 'agent') return fail(404, 'not_found', 'Agent not found');
      const { leadId } = (await request.json()) as { leadId: string };
      const lead = activeLead(leadId);
      if (!lead) return fail(422, 'validation', say(request, INVALID));
      agent.leadId = lead.id;
      writeAudit(actor, 'agent_group_changed', `${agent.name} → ${lead.name}`);
      return HttpResponse.json(agent);
    },
  ),

  secured.post<{ id: string }>(
    '/agents/:id/reset-password',
    'partners.manage',
    ({ params, user: { actor } }) => {
      const agent = findAgent(params.id);
      if (!agent) return fail(404, 'not_found', 'Agent not found');
      writeAudit(actor, 'agent_password_reset', agent.name);
      return new HttpResponse(null, { status: 204 });
    },
  ),

  secured.post<{ id: string }>(
    '/agents/:id/transfer-leads',
    'partners.manage',
    ({ params, request, user: { actor } }) => {
      const agent = findAgent(params.id);
      if (!agent) return fail(404, 'not_found', 'Agent not found');
      const lead = agent.leadId ? findAgent(agent.leadId) : undefined;
      if (!lead) {
        return fail(
          409,
          'no_lead',
          say(request, { ru: 'У агента нет руководителя', uz: 'Agentning rahbari yo‘q' }),
        );
      }
      writeAudit(actor, 'leads_transferred', `${agent.name} → ${lead.name}`);
      return new HttpResponse(null, { status: 204 });
    },
  ),

  secured.get('/banks', 'partners.manage', () =>
    HttpResponse.json(db.banks.map((bank) => ({ ...bank, pendingApproval: bankPending(bank) }))),
  ),

  secured.post('/banks', 'partners.manage', async ({ request, user: { actor } }) => {
    const form = await request.formData();
    const name = textField(form, 'name');
    const phone = digits(textField(form, 'adminPhone'));
    const file = form.get('branchesFile');
    if (!name || !isUzPhone(phone) || !(file instanceof File)) {
      return fail(422, 'validation', say(request, INVALID));
    }
    if (db.banks.some((b) => b.name.toLowerCase() === name.toLowerCase())) {
      return fail(
        409,
        'bank_exists',
        say(request, { ru: 'Такой банк уже заведён', uz: 'Bunday bank allaqachon qo‘shilgan' }),
      );
    }
    const bank: Bank = {
      id: nextId('bk'),
      name,
      branches: await countBranches(file),
      admin: { name: null, phone },
      merchants: 0,
      status: 'invited',
      openRequests: 0,
    };
    db.banks.push(bank);
    writeAudit(actor, 'bank_created', name);
    return HttpResponse.json(bank, { status: 201 });
  }),

  ...(['block', 'unblock'] as const).map((command) =>
    secured.post<{ id: string }>(
      `/banks/:id/${command}`,
      'partners.manage',
      ({ params, request, user: { actor } }) => {
        const bank = db.banks.find((b) => b.id === params.id);
        if (!bank) return fail(404, 'not_found', 'Bank not found');
        if ((command === 'block') !== (bank.status !== 'blocked') || bankPending(bank)) {
          return fail(
            409,
            'not_allowed',
            say(request, {
              ru: 'Действие уже ждёт подтверждения',
              uz: 'Amal allaqachon tasdiqlashni kutmoqda',
            }),
          );
        }
        const kind = command === 'block' ? 'bank_block' : 'bank_unblock';
        return HttpResponse.json(
          openApproval(actor, {
            kind,
            target: bank.name,
            reason: command === 'block' ? 'Приостановлен договор с банком' : 'Договор продлён',
            payload: { kind, bankId: bank.id },
          }),
          { status: 202 },
        );
      },
    ),
  ),
];
