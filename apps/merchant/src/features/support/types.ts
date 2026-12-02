import type { ISODate } from '@/shared/types/domain';

export interface ChatMessage {
  id: string;
  fromMe: boolean;
  text: string;
  at: ISODate;
}

export interface SendResult {
  message: ChatMessage;
  /** When the operator's reply is expected; the client shows «печатает…» until then. */
  replyAt: ISODate | null;
}
