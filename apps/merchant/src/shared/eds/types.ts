import type { ISODate } from '@/shared/types/domain';

export interface Certificate {
  id: string;
  /** Serial number of the certificate, hexadecimal. */
  serial: string | null;
  holder: string;
  /** Key of an organisation, or a personal one: a sole proprietor signs with it. */
  kind: 'director' | 'individual';
  orgName: string | null;
  /** STIR of the organisation; null for a personal key. */
  inn: string | null;
  /** Of the key's holder, in both kinds of keys. */
  pinfl: string | null;
  validFrom: ISODate | null;
  validTo: ISODate;
  expired: boolean;
}

/** The number a key signs for: STIR of an organisation key, PINFL of a personal one. */
export const taxIdOfKey = (cert: Certificate) => cert.inn ?? cert.pinfl;

export type EdsErrorCode =
  /** E-IMZO is not installed or not running. */
  | 'not_installed'
  /**
   * The browser does not let this site reach programs on this computer (Chrome's local network access),
   * so E-IMZO may be running and still out of reach.
   */
  | 'blocked'
  /** E-IMZO is older than the API this app relies on. */
  | 'outdated'
  /** E-IMZO refused the site's API-KEY (wrong domain or key). */
  | 'api_key'
  /** E-IMZO is running but did not answer in time (busy, or a window of its own is waiting). */
  | 'no_response'
  | 'wrong_password'
  | 'cancelled'
  | 'failed';

export class EdsError extends Error {
  constructor(
    readonly code: EdsErrorCode,
    message: string = code,
  ) {
    super(message);
    this.name = 'EdsError';
  }
}

/** What the app needs from E-IMZO. */
export interface EdsClient {
  /** False when E-IMZO is not reachable; rejects with EdsError when it is there but unusable. */
  isAvailable: () => Promise<boolean>;
  certificates: () => Promise<Certificate[]>;
  /**
   * Signs `data` (text, signed as UTF-8; or bytes already in base64) and returns an attached PKCS#7 in base64.
   * The key password or PIN is asked by E-IMZO in its own window — never by the page.
   */
  sign: (certificateId: string, data: string, encoding?: 'text' | 'base64') => Promise<string>;
}
