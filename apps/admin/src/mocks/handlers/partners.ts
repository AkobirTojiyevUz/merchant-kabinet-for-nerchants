import { HttpResponse } from 'msw';
import type { Agent, Bank, NewAgent } from '@/features/partners/types';
import { REGIONS } from '@/shared/types/domain';
import { db, nextId, writeAudit } from '../db';
import { textField } from '../http';
import { fail, secured } from '../http';
import { say } from '../http';

const digits = (value: string | undefined) => (value ?? '').replace(/\D/g, '');
const isUzPhone = (phone: string) => /^998\d{9}$/.test(phone);

async function countBranches(file: File) {
  if (!file.name.toLowerCase().endsWith('.csv')) return Math.max(1, Math.round(file.size / 1024));
  const rows = (await file.text()).split(/\r?\n/).filter((line) => line.trim());
  return Math.max(0, rows.length - 1);
}

export const partnerHandlers = [
  secured.get('/agents', 'partners.manage', () => HttpResponse.json(db.agents)),

  secured.post('/agents', 'partners.manage', async ({ request, user: { actor } }) => {
    const body = (await request.json()) as NewAgent;
    const phone = digits(body.phone);
    if (!body.name?.trim() || !isUzPhone(phone) || !REGIONS.includes(body.region)) {
      return fail(
        422,
        'validation',
        say(request, { ru: 'Проверьте поля формы', uz: 'Forma maydonlarini tekshiring' }),
      );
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
      phone,
      region: body.region,
      lead: null,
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
      const agent = db.agents.find((a) => a.id === params.id);
      if (!agent) return fail(404, 'not_found', 'Agent not found');
      const { status } = (await request.json()) as Pick<Agent, 'status'>;
      agent.status = status;
      writeAudit(actor, status === 'blocked' ? 'agent_blocked' : 'agent_unblocked', agent.name);
      return HttpResponse.json(agent);
    },
  ),

  secured.post<{ id: string }>(
    '/agents/:id/transfer-leads',
    'partners.manage',
    ({ params, request, user: { actor } }) => {
      const agent = db.agents.find((a) => a.id === params.id);
      if (!agent) return fail(404, 'not_found', 'Agent not found');
      if (!agent.lead) {
        return fail(
          409,
          'no_lead',
          say(request, { ru: 'У агента нет руководителя', uz: 'Agentning rahbari yo‘q' }),
        );
      }
      writeAudit(actor, 'leads_transferred', `${agent.name} → ${agent.lead}`);
      return new HttpResponse(null, { status: 204 });
    },
  ),

  secured.get('/banks', 'partners.manage', () => HttpResponse.json(db.banks)),

  secured.post('/banks', 'partners.manage', async ({ request, user: { actor } }) => {
    const form = await request.formData();
    const name = textField(form, 'name');
    const phone = digits(textField(form, 'adminPhone'));
    const file = form.get('branchesFile');
    if (!name || !isUzPhone(phone) || !(file instanceof File)) {
      return fail(
        422,
        'validation',
        say(request, { ru: 'Проверьте поля формы', uz: 'Forma maydonlarini tekshiring' }),
      );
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
];
