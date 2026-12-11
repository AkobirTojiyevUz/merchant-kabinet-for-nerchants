import dayjs from 'dayjs';
import { HttpResponse } from 'msw';
import type {
  RegistrationIssue,
  RegistrationReasonGroup,
  RegistrationStep,
  UnfinishedRegistration,
} from '@/features/registrations/types';
import { db, now, writeAudit } from '../db';
import { fail, secured } from '../http';
import { REGISTRATION_LINK_DAYS, type PipelineEntry } from '../seed';

type IdParams = { id: string };

const ISSUE: Record<RegistrationIssue, { step: RegistrationStep; group: RegistrationReasonGroup }> = {
  link_not_opened: { step: 'link', group: 'link' },
  key_not_found: { step: 'eds', group: 'eds' },
  certificate_expired: { step: 'eds', group: 'eds' },
  phone_unconfirmed: { step: 'data', group: 'data' },
  name_taken: { step: 'data', group: 'data' },
  no_terminals: { step: 'data', group: 'terms' },
};

/** Attempts that stopped before the merchant cabinet and whose link is still valid. */
export const unfinishedRegistrations = () =>
  db.pipeline.filter(
    (p) => p.issue && dayjs(p.startedAt).isAfter(dayjs().subtract(REGISTRATION_LINK_DAYS, 'day')),
  );

const remindedToday = (at: string | null) => !!at && dayjs(at).isSame(dayjs(now()), 'day');

function toRow(entry: PipelineEntry): UnfinishedRegistration {
  const issue = entry.issue!;
  const owner = [...db.agents, ...db.banks].find((o) => o.id === entry.ownerId);
  return {
    id: entry.id,
    name: entry.name,
    inn: entry.inn,
    phone: entry.phone,
    channel: entry.channel,
    ownerName: owner?.name ?? null,
    ...ISSUE[issue],
    issue,
    issueParams: {
      attempts: '3',
      days: String(Math.max(1, dayjs().diff(dayjs(entry.startedAt), 'day'))),
      name: entry.name,
    },
    startedAt: entry.startedAt,
    remindedToday: remindedToday(entry.remindedAt),
  };
}

const findEntry = (id: string) => unfinishedRegistrations().find((p) => p.id === id);

export const registrationHandlers = [
  secured.get('/registrations', 'registrations.view', () =>
    HttpResponse.json(
      unfinishedRegistrations()
        .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
        .map(toRow),
    ),
  ),

  secured.post<IdParams>('/registrations/:id/remind', 'registrations.view', ({ params, user: { actor } }) => {
    const entry = findEntry(params.id);
    if (!entry) return fail(404, 'not_found', 'Registration not found');
    if (remindedToday(entry.remindedAt)) return fail(409, 'already_reminded', 'Already reminded today');
    entry.remindedAt = now();
    writeAudit(actor, 'registration_reminded', entry.name);
    return new HttpResponse(null, { status: 204 });
  }),

  secured.post<IdParams>(
    '/registrations/:id/notify-agent',
    'registrations.view',
    ({ params, user: { actor } }) => {
      const entry = findEntry(params.id);
      if (!entry || entry.channel !== 'agent') return fail(404, 'not_found', 'Registration not found');
      writeAudit(actor, 'registration_sent_to_agent', entry.name);
      return new HttpResponse(null, { status: 204 });
    },
  ),
];
