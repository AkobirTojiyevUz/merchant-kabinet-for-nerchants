import { delay } from 'msw';
import dayjs from 'dayjs';
import { EdsError, type Certificate, type EdsClient } from '@/shared/eds/client';
import { pkcs7Contains, readPkcs7 } from './pkcs7';

/** Keys a demo machine "has" in E-IMZO. */
export const DEMO_CERTIFICATES: Certificate[] = [
  {
    id: 'cert-primer-savdo',
    holder: 'Каримов Алишер Бахромович',
    kind: 'director',
    orgName: 'ООО «Пример Савдо»',
    inn: '301234567',
    pinflMasked: null,
    validTo: '2027-03-14',
    expired: false,
  },
  {
    id: 'cert-primer-market',
    holder: 'Алимов Жасур Тахирович',
    kind: 'director',
    orgName: 'ООО «Пример Маркет»',
    inn: '301234568',
    pinflMasked: null,
    validTo: '2027-10-05',
    expired: false,
  },
  {
    id: 'cert-oila-mebel',
    holder: 'Юсупов Шерзод',
    kind: 'director',
    orgName: 'ЧП «Oila Mebel»',
    inn: '305900114',
    pinflMasked: null,
    validTo: '2027-09-20',
    expired: false,
  },
  {
    id: 'cert-halol-savdo',
    holder: 'Рахимова Нигора',
    kind: 'director',
    orgName: 'ООО «Halol Savdo»',
    inn: '306111222',
    pinflMasked: null,
    validTo: '2027-06-01',
    expired: false,
  },
  {
    id: 'cert-primer-logistik',
    holder: 'Каримов Алишер Бахромович',
    kind: 'director',
    orgName: 'ООО «Пример Логистик»',
    inn: '304876543',
    pinflMasked: null,
    validTo: '2027-08-02',
    expired: false,
  },
  {
    id: 'cert-yangi-savdo',
    holder: 'Турсунов Бобур',
    kind: 'director',
    orgName: 'ЧП «Yangi Savdo»',
    inn: '309876543',
    pinflMasked: null,
    validTo: '2028-03-01',
    expired: false,
  },
  {
    id: 'cert-karimov-trade',
    holder: 'Каримов Алишер Бахромович',
    kind: 'director',
    orgName: 'ЧП «Karimov Trade»',
    inn: '309112233',
    pinflMasked: null,
    validTo: '2027-11-30',
    expired: false,
  },
  {
    id: 'cert-personal',
    holder: 'Каримов Алишер Бахромович',
    kind: 'individual',
    orgName: null,
    inn: null,
    pinflMasked: '3120*****',
    validTo: '2026-03-02',
    expired: true,
  },
];

/**
 * A stand-in for an attached PKCS#7: carries the key and the signed text so the mock
 * backend can play E-IMZO-SERVER (`/backend/auth`, `/backend/pkcs7/verify/attached`).
 */
const MOCK_PREFIX = 'mock-pkcs7:';

export const readMockPkcs7 = (pkcs7: string) => {
  try {
    const decoded = decodeURIComponent(atob(pkcs7));
    if (!decoded.startsWith(MOCK_PREFIX)) return null;
    const [certificateId, ...data] = decoded.slice(MOCK_PREFIX.length).split('|');
    const certificate = DEMO_CERTIFICATES.find((c) => c.id === certificateId);
    return certificate ? { certificate, data: data.join('|') } : null;
  } catch {
    return null;
  }
};

/* ───────────── E-IMZO-SERVER stand-in ───────────── */

const CHALLENGE_TTL_MS = 120_000;
const challenges = new Map<string, number>();

/** `/frontend/challenge`: single-use, lives two minutes. */
export function issueChallenge() {
  const challenge = crypto.randomUUID();
  challenges.set(challenge, Date.now() + CHALLENGE_TTL_MS);
  return challenge;
}

/**
 * `/backend/auth`: the signature must carry a challenge we issued and haven't used.
 * Status codes follow E-IMZO-SERVER: -10 invalid signature, -20 challenge unknown or expired.
 */
export function authenticate(pkcs7: string) {
  const signed = readMockPkcs7(pkcs7) ?? readSigned(pkcs7);
  if (!signed) return { status: -10 as const };
  const expiresAt = challenges.get(signed.data);
  challenges.delete(signed.data);
  if (!expiresAt || expiresAt < Date.now()) return { status: -20 as const };
  return { status: 1 as const, certificate: signed.certificate };
}

/** A real PKCS#7 from E-IMZO (VITE_EDS=eimzo): find which of our challenges it carries. */
function readSigned(pkcs7: string) {
  const real = readPkcs7(pkcs7);
  if (!real) return null;
  const data = [...challenges.keys()].find((c) => pkcs7Contains(real.bytes, c)) ?? '';
  return { certificate: real.certificate, data };
}

export const mockEdsClient: EdsClient = {
  isAvailable: () => Promise.resolve(true),
  async certificates() {
    await delay(300);
    return DEMO_CERTIFICATES.map((c) => ({ ...c, expired: dayjs(c.validTo).isBefore(dayjs()) }));
  },
  /** Real E-IMZO shows its own password window here; the simulator just takes a moment. */
  async sign(certificateId, data) {
    await delay(1200);
    if (!DEMO_CERTIFICATES.some((c) => c.id === certificateId)) throw new EdsError('failed');
    return btoa(encodeURIComponent(`${MOCK_PREFIX}${certificateId}|${data}`));
  },
};
