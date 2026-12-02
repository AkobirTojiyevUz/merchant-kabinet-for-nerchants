import { queryOptions } from '@tanstack/react-query';
import { unwrap } from '@uzcard/ui';
import { http } from '@/shared/api';
import type { ChatMessage, SendResult } from './types';

export const supportApi = {
  messages: () => unwrap(http.get<ChatMessage[]>('/support/messages')),
  send: (text: string) => unwrap(http.post<SendResult>('/support/messages', { text })),
};

export const supportKeys = {
  messages: (merchantId: string) => ['support', merchantId, 'messages'] as const,
};

export const supportQueries = {
  messages: (merchantId: string, polling: boolean) =>
    queryOptions({
      queryKey: supportKeys.messages(merchantId),
      queryFn: supportApi.messages,
      refetchInterval: polling ? 1_500 : 30_000,
    }),
};
