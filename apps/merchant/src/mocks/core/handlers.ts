import { HttpResponse } from 'msw';
import { contextOf, meOf, merchantRoute, open, secured } from './db';

/** Session-level endpoints every page relies on. Feature endpoints live next to their features. */
export const coreHandlers = [
  secured.get('/me', null, ({ user }) => HttpResponse.json(meOf(user))),

  merchantRoute('get', '/context', null, ({ merchant }) => HttpResponse.json(contextOf(merchant.id))),

  /** Public: registration signs in with E-IMZO before any account exists. */
  open.post('/eds/challenge', async ({ request }) => {
    const { items } = (await request.json()) as { items: string[] };
    return HttpResponse.json({ challenge: btoa(encodeURIComponent(`${Date.now()}|${items.join('|')}`)) });
  }),
];
