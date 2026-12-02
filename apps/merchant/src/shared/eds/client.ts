import type { ISODate } from '@/shared/types/domain';

export interface Certificate {
  id: string;
  holder: string;
  /** Director of an organisation, or a personal (individual) key. */
  kind: 'director' | 'individual';
  orgName: string | null;
  inn: string | null;
  pinflMasked: string | null;
  validTo: ISODate;
  expired: boolean;
}

export class EdsError extends Error {
  constructor(
    readonly code: 'not_installed' | 'wrong_password' | 'cancelled' | 'failed',
    message: string = code,
  ) {
    super(message);
    this.name = 'EdsError';
  }
}

/** What the app needs from E-IMZO. The browser plug-in implementation lives behind this. */
export interface EdsClient {
  isAvailable: () => Promise<boolean>;
  certificates: () => Promise<Certificate[]>;
  /** Signs the server challenge, returns a PKCS#7 signature (base64). */
  sign: (certificateId: string, password: string, challenge: string) => Promise<string>;
}

const unavailable: EdsClient = {
  isAvailable: () => Promise.resolve(false),
  certificates: () => Promise.reject(new EdsError('not_installed')),
  sign: () => Promise.reject(new EdsError('not_installed')),
};

let active: EdsClient = unavailable;

/** Wired at start-up: the E-IMZO adapter in production, a simulator in mock mode. */
export const registerEdsClient = (client: EdsClient) => {
  active = client;
};

export const eds: EdsClient = {
  isAvailable: () => active.isAvailable(),
  certificates: () => active.certificates(),
  sign: (id, password, challenge) => active.sign(id, password, challenge),
};
