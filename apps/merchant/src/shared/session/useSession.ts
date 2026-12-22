import { createContext, use } from 'react';
import type { Me, Membership, MerchantContext } from '@/shared/types/domain';
import type { TaxIdType } from '@/shared/taxId';
import type { Access } from './access';

export interface SessionValue {
  status: 'checking' | 'anonymous' | 'authenticated';
  me: Me | null;
  /** Role of the user in the selected legal entity. */
  membership: Membership | null;
  merchantId: string | null;
  /** Organisation or sole proprietor: context of the texts that name the tax number. */
  taxIdType: TaxIdType;
  /** Live state of the selected legal entity (banners, counters, setup). */
  merchant: MerchantContext | null;
  access: Access;
  signIn: (token: string) => void;
  signOut: () => Promise<void>;
  switchMerchant: (merchantId: string) => void;
  refreshContext: () => Promise<void>;
}

export const sessionKeys = {
  me: ['me'] as const,
  context: (merchantId: string | null) => ['merchant-context', merchantId] as const,
};

export const SessionContext = createContext<SessionValue | null>(null);

export function useSession() {
  const ctx = use(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside <SessionProvider>');
  return ctx;
}

/**
 * Id of the selected legal entity for cabinet pages (always set there — the
 * session guard waits for it). Include it in query keys so switching entities
 * never shows another entity's cached data.
 */
export function useMerchantId() {
  const { merchantId } = useSession();
  if (!merchantId) throw new Error('useMerchantId is only available inside the cabinet');
  return merchantId;
}
