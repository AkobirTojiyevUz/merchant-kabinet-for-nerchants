import type { ISODate } from '@/shared/types/domain';

export type TicketStatus = 'open' | 'closed';

export interface TicketMessage {
  id: string;
  from: 'merchant' | 'support';
  text: string;
  at: ISODate;
  /** Employee who answered; only for support messages. */
  by?: string;
}

/** Conversation started from the «Помощь» button in the merchant cabinet. */
export interface Ticket {
  id: string;
  merchantId: string;
  merchantName: string;
  author: { name: string; role: 'owner' | 'accountant' | 'cashier' };
  topic: string;
  status: TicketStatus;
  messages: TicketMessage[];
}

export type TicketSummary = Omit<Ticket, 'messages'> & { lastMessage: TicketMessage };
