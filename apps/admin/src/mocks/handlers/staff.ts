import { HttpResponse } from 'msw';
import type { StaffMember } from '@/features/staff/types';
import { db } from '../db';
import { paginate, secured } from '../http';

const toMember = ({ id, name, login, role, lastLoginAt, status }: StaffMember): StaffMember => ({
  id,
  name,
  login,
  role,
  lastLoginAt,
  status,
});

export const staffHandlers = [
  secured.get('/staff', 'staff.manage', () => HttpResponse.json(db.staff.map(toMember))),

  secured.get('/audit-log', 'audit.view', ({ request }) => {
    const url = new URL(request.url);
    const actorId = url.searchParams.get('actorId');
    const action = url.searchParams.get('action');

    const rows = db.audit
      .filter((entry) => !actorId || entry.actor.id === actorId)
      .filter((entry) => !action || entry.action === action)
      .toSorted((a, b) => b.at.localeCompare(a.at));

    return HttpResponse.json(paginate(rows, url));
  }),
];
