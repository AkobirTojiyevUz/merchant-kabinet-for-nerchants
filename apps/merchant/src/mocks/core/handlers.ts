import { HttpResponse } from 'msw';
import { issueChallenge } from '../eds';
import { contextOf, meOf, merchantRoute, open, secured } from './db';

/** Session-level endpoints every page relies on. Feature endpoints live next to their features. */
export const coreHandlers = [
  secured.get('/me', null, ({ user }) => HttpResponse.json(meOf(user))),

  merchantRoute('get', '/context', null, ({ merchant }) => HttpResponse.json(contextOf(merchant.id))),

  /** Public: sign-in and registration sign a challenge of E-IMZO-SERVER before any session exists. */
  open.get('/eds/challenge', () =>
    HttpResponse.json({ challenge: issueChallenge() }, { headers: { 'Cache-Control': 'no-store' } }),
  ),

  /** The exact text an action is signed over; the server checks the signed copy against it. */
  open.post('/eds/documents', async ({ request }) => {
    const { items } = (await request.json()) as { items: string[] };
    return HttpResponse.json({ document: [...items, new Date().toISOString()].join('\n') });
  }),
];
