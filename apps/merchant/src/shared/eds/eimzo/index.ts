import dayjs from 'dayjs';
import { env } from '@/config/env';
import { EdsError, type Certificate, type EdsClient } from '../types';
import {
  capiws,
  CapiwsCallError,
  CapiwsConnectionError,
  CapiwsTimeoutError,
  QUICK_TIMEOUT_MS,
  type CapiwsAnswer,
} from './capiws';

/**
 * E-IMZO adapter for PFX keys (the keys legal entities keep in E-IMZO).
 *
 * The key password is never seen by the page: `create_pkcs7` makes E-IMZO show its own
 * password window. The `keyId` returned by `load_key` is kept in memory, because E-IMZO
 * remembers a password (for 6 hours, when the user ticks «Запомнить на 6 час.») only
 * inside that key session; a fresh `load_key` would ask again.
 *
 * https://github.com/qo0p/e-imzo-doc — sections 1.1–1.3.
 */

/** Oldest E-IMZO with the PFX API used here (vendor demo `e-imzo-init.js`). */
const MIN_VERSION = { major: 3, minor: 37 };

/** E-IMZO drops a key session after 24 hours; reload a little earlier. */
const KEY_SESSION_MS = 23 * 60 * 60_000;

/** Vendor keys that open E-IMZO to pages served from the developer's own machine. */
const LOCAL_API_KEYS: Record<string, string> = {
  localhost:
    '96D0C1491615C82B9A54D9989779DF825B690748224C2B04F500F370D51827CE2644D8D4A82C18184D73AB8530BB8ED537269603F61DB0D03D2104ABF789970B',
  '127.0.0.1':
    'A7BCFA5D490B351BE0754130DF03A068F855DB4333D43921125B9CF2670EF6A40370C646B90401955E1F7BC9CDBF59CE0B2C5467D820BE189C845D0B79CFC96F',
};

interface PfxEntry {
  disk: string;
  path: string;
  name: string;
  alias: string;
}

const pfxFiles = new Map<string, PfxEntry>();
const keySessions = new Map<string, { keyId: string; loadedAt: number }>();

/* ───────────── start-up: version check and API-KEY ───────────── */

let ready: Promise<void> | null = null;

/**
 * Chrome lets a site on the internet open a socket to 127.0.0.1 only after the user allows it
 * (local network access). Names differ between versions; an unknown name throws and is skipped.
 */
async function localAccessState(): Promise<PermissionState | null> {
  for (const name of ['loopback-network', 'local-network-access', 'local-network']) {
    try {
      return (await navigator.permissions.query({ name } as unknown as PermissionDescriptor)).state;
    } catch {
      // this browser does not know the permission by that name
    }
  }
  return null;
}

async function version() {
  try {
    return await capiws.version();
  } catch (e) {
    // a refused socket looks like a missing E-IMZO; tell the two apart when the browser itself said no,
    // or when the socket never opened because the browser's question was left unanswered
    if (e instanceof CapiwsConnectionError) {
      const access = await localAccessState();
      if (access === 'denied' || (access === 'prompt' && e.closeCode === null))
        throw new EdsError('blocked', e.message);
    }
    throw e;
  }
}

async function connect() {
  const { major, minor } = await version();
  const installed = Number(major) * 100 + Number(minor);
  if (!installed || installed < MIN_VERSION.major * 100 + MIN_VERSION.minor) throw new EdsError('outdated');

  // E-IMZO v6 loads the key for the page's domain by itself; on a test host «Режим разработчика» replaces it.
  const keys = { ...LOCAL_API_KEYS, ...env.eimzoApiKeys };
  const key = keys[window.location.hostname];
  if (key) {
    await capiws.apikey([window.location.hostname, key]).catch((e: unknown) => {
      throw new EdsError('api_key', e instanceof Error ? e.message : undefined);
    });
  }
}

function ensureReady() {
  ready ??= connect().catch((e: unknown) => {
    ready = null; // let the next call retry, e.g. after the user installs or starts E-IMZO
    throw toEdsError(e);
  });
  return ready;
}

/* ───────────── errors ───────────── */

function toEdsError(e: unknown): EdsError {
  if (e instanceof EdsError) return e;
  if (e instanceof CapiwsTimeoutError) return new EdsError('no_response', e.message);
  if (e instanceof CapiwsConnectionError) return new EdsError('not_installed', e.message);
  if (e instanceof CapiwsCallError) {
    // a wrong PFX password surfaces as a failed decryption of the private key
    if (e.reason.includes('BadPaddingException')) return new EdsError('wrong_password', e.reason);
    // E-IMZO v6 checks the site's API-KEY on the first real call: «API-key для домена … недействителен»
    if (/api-?key/i.test(e.reason)) return new EdsError('api_key', e.reason);
    return new EdsError('failed', e.reason);
  }
  return new EdsError('failed', e instanceof Error ? e.message : String(e));
}

/* ───────────── certificates ───────────── */

/**
 * Reads the subject line E-IMZO gives as `alias`, e.g.
 * `cn=karimov alisher,o=ooo primer,1.2.860.3.16.1.1=301234567,serialnumber=…,validto=2027.03.14 23:59:59`.
 * Values may contain commas, so split only before `,attribute=`.
 */
function parseAlias(alias: string) {
  const fields: Record<string, string> = {};
  const normalised = alias
    .replace(/1\.2\.860\.3\.16\.1\.1=/i, 'INN=')
    .replace(/1\.2\.860\.3\.16\.1\.2=/i, 'PINFL=');
  for (const part of normalised.split(/,(?=[a-z]+=)/i)) {
    const eq = part.indexOf('=');
    if (eq > 0) fields[part.slice(0, eq).trim().toUpperCase()] = part.slice(eq + 1).trim();
  }
  return fields;
}

const certificateDate = (value: string | undefined) =>
  value ? dayjs(value.replace(/\./g, '-').replace(' ', 'T')).format('YYYY-MM-DD') : '';

function toCertificate(entry: PfxEntry, index: number): Certificate | null {
  const f = parseAlias(entry.alias);
  // keys without INN or PINFL are not personal signature keys (e.g. server certificates)
  if (!f.INN && !f.PINFL) return null;
  const validTo = certificateDate(f.VALIDTO);
  return {
    id: `pfx-${f.SERIALNUMBER ?? index}-${index}`,
    serial: f.SERIALNUMBER ?? null,
    holder: (f.CN ?? '').toUpperCase(),
    kind: f.INN ? 'director' : 'individual',
    orgName: f.O ? f.O.toUpperCase() : null,
    inn: f.INN ?? null,
    pinfl: f.PINFL ?? null,
    validFrom: certificateDate(f.VALIDFROM) || null,
    validTo,
    expired: !validTo || dayjs(validTo).endOf('day').isBefore(dayjs()),
  };
}

async function certificates(): Promise<Certificate[]> {
  await ensureReady();
  try {
    const { certificates: list } = await capiws.call<CapiwsAnswer & { certificates: PfxEntry[] }>(
      'pfx',
      'list_all_certificates',
      undefined,
      QUICK_TIMEOUT_MS,
    );
    pfxFiles.clear();
    return list.flatMap((entry, i) => {
      const cert = toCertificate(entry, i);
      if (!cert) return [];
      pfxFiles.set(cert.id, entry);
      return [cert];
    });
  } catch (e) {
    throw toEdsError(e);
  }
}

/* ───────────── signing ───────────── */

async function loadKey(certificateId: string) {
  const file = pfxFiles.get(certificateId);
  if (!file) throw new EdsError('failed', 'Key is no longer listed by E-IMZO');
  const { keyId } = await capiws.call<CapiwsAnswer & { keyId: string }>('pfx', 'load_key', [
    file.disk,
    file.path,
    file.name,
    file.alias,
  ]);
  keySessions.set(certificateId, { keyId, loadedAt: Date.now() });
  return keyId;
}

async function keyIdFor(certificateId: string) {
  const session = keySessions.get(certificateId);
  if (session && Date.now() - session.loadedAt < KEY_SESSION_MS)
    return { keyId: session.keyId, cached: true };
  return { keyId: await loadKey(certificateId), cached: false };
}

/** UTF-8 text → base64, the form `create_pkcs7` takes its data in. */
export function utf8ToBase64(text: string) {
  let binary = '';
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
  return btoa(binary);
}

const createPkcs7 = (keyId: string, data64: string) =>
  capiws
    .call<CapiwsAnswer & { pkcs7_64: string }>('pkcs7', 'create_pkcs7', [data64, keyId, 'no'])
    .then((answer) => answer.pkcs7_64);

async function sign(
  certificateId: string,
  data: string,
  encoding: 'text' | 'base64' = 'text',
): Promise<string> {
  await ensureReady();
  const data64 = encoding === 'base64' ? data : utf8ToBase64(data);
  try {
    const { keyId, cached } = await keyIdFor(certificateId);
    try {
      return await createPkcs7(keyId, data64);
    } catch (e) {
      // an expired or forgotten key session: load the key again once
      if (!cached || !(e instanceof CapiwsCallError) || e.reason.includes('BadPaddingException')) throw e;
      keySessions.delete(certificateId);
      return await createPkcs7(await loadKey(certificateId), data64);
    }
  } catch (e) {
    throw toEdsError(e);
  }
}

export const eimzoClient: EdsClient = {
  isAvailable: () =>
    ensureReady().then(
      () => true,
      (e: unknown) => {
        // an outdated E-IMZO or a refused API-KEY is still «installed»: let the caller show why
        if (e instanceof EdsError && e.code !== 'not_installed') throw e;
        return false;
      },
    ),
  certificates,
  sign,
};
