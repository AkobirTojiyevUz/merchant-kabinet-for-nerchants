import { HttpResponse } from 'msw';
import type { TicketSummary } from '@/features/support/types';
import { db, nextId, now, writeAudit } from '../db';
import { fail, secured } from '../http';

type IdParams = { id: string };

const findTicket = (id: string) => db.tickets.find((t) => t.id === id);

export const supportHandlers = [
  secured.get('/support/tickets', 'support.manage', () =>
    HttpResponse.json(
      db.tickets
        .map<TicketSummary>(({ messages, ...ticket }) => ({ ...ticket, lastMessage: messages.at(-1)! }))
        .sort((a, b) => b.lastMessage.at.localeCompare(a.lastMessage.at)),
    ),
  ),

  secured.get<IdParams>('/support/tickets/:id', 'support.manage', ({ params }) => {
    const ticket = findTicket(params.id);
    return ticket ? HttpResponse.json(ticket) : fail(404, 'not_found', 'Ticket not found');
  }),

  secured.post<IdParams>(
    '/support/tickets/:id/messages',
    'support.manage',
    async ({ params, request, user: { actor } }) => {
      const ticket = findTicket(params.id);
      if (!ticket) return fail(404, 'not_found', 'Ticket not found');
      if (ticket.status === 'closed') return fail(409, 'ticket_closed', 'Ticket is closed');
      const text = ((await request.json()) as { text?: string }).text?.trim();
      if (!text) return fail(422, 'empty_message', 'Message is empty');
      const message = { id: nextId('tm'), from: 'support' as const, text, at: now(), by: actor.name };
      ticket.messages.push(message);
      writeAudit(actor, 'ticket_replied', `${ticket.merchantName} · ${ticket.topic}`);
      return HttpResponse.json(message, { status: 201 });
    },
  ),

  secured.post<IdParams>('/support/tickets/:id/close', 'support.manage', ({ params, user: { actor } }) => {
    const ticket = findTicket(params.id);
    if (!ticket) return fail(404, 'not_found', 'Ticket not found');
    ticket.status = 'closed';
    writeAudit(actor, 'ticket_closed', `${ticket.merchantName} · ${ticket.topic}`);
    return new HttpResponse(null, { status: 204 });
  }),
];
