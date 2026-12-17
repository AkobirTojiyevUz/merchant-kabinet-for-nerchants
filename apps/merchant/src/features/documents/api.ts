import { queryOptions } from '@tanstack/react-query';
import { unwrap } from '@uzcard/ui';
import { http, merchantPath } from '@/shared/api';
import type { ISODate } from '@/shared/types/domain';
import { signedRequest, type SignedAction } from '@/shared/eds/api';
import type { OfferRecord } from '@/shared/types/entities';

export interface SignLogEntry {
  id: string;
  at: ISODate;
  items: string[];
  signer: string;
}

export const documentsApi = {
  offers: (m: string) => unwrap(http.get<OfferRecord[]>(merchantPath(m, '/offers'))),
  offer: (m: string, id: string) => unwrap(http.get<OfferRecord>(merchantPath(m, `/offers/${id}`))),
  sign: (m: string, id: string, signed: SignedAction) =>
    unwrap(http.post<OfferRecord>(merchantPath(m, `/offers/${id}/sign`), signed, signedRequest(signed))),
  signLog: (m: string) => unwrap(http.get<SignLogEntry[]>(merchantPath(m, '/sign-log'))),
};

export const documentUrls = {
  offerText: (id: string) => `/offers/${id}.pdf`,
  signed: (m: string, docNumber: string) => merchantPath(m, `/documents/${docNumber}.pdf`),
  signLogEntry: (m: string, id: string) => merchantPath(m, `/sign-log/${id}.pdf`),
};

export const documentKeys = {
  all: (m: string) => ['documents', m] as const,
};

export const documentQueries = {
  offers: (m: string) =>
    queryOptions({ queryKey: [...documentKeys.all(m), 'offers'], queryFn: () => documentsApi.offers(m) }),
  offer: (m: string, id: string) =>
    queryOptions({
      queryKey: [...documentKeys.all(m), 'offer', id],
      queryFn: () => documentsApi.offer(m, id),
    }),
  signLog: (m: string) =>
    queryOptions({ queryKey: [...documentKeys.all(m), 'sign-log'], queryFn: () => documentsApi.signLog(m) }),
};
