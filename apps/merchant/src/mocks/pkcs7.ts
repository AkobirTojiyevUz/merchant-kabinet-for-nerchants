import dayjs from 'dayjs';
import type { Certificate } from '@/shared/eds/client';

/**
 * Reads a real attached PKCS#7 from E-IMZO well enough for the mock backend to stand in
 * for E-IMZO-SERVER: who signed it and what was signed. It does NOT check the signature or
 * the certificate chain — that is exactly what E-IMZO-SERVER does on the real backend.
 */

interface Node {
  tag: number;
  /** content bytes; empty for constructed nodes of indefinite length */
  value: Uint8Array;
  children: Node[];
}

const CONSTRUCTED = 0x20;

function readNodes(bytes: Uint8Array, start: number, end: number, out: Node[]): number {
  let pos = start;
  while (pos < end) {
    const tag = bytes[pos++];
    if (tag === 0 && bytes[pos] === 0) return pos + 1; // end-of-contents of an indefinite length
    let length = bytes[pos++];
    const indefinite = length === 0x80;
    if (length > 0x80) {
      const size = length & 0x7f;
      length = 0;
      for (let i = 0; i < size; i++) length = length * 256 + bytes[pos++];
    }
    const node: Node = { tag, value: new Uint8Array(), children: [] };
    if (indefinite) {
      pos = readNodes(bytes, pos, end, node.children);
    } else {
      node.value = bytes.subarray(pos, pos + length);
      if (tag & CONSTRUCTED) readNodes(bytes, pos, pos + length, node.children);
      pos += length;
    }
    out.push(node);
  }
  return pos;
}

function readOid(value: Uint8Array) {
  const parts = [Math.floor(value[0] / 40), value[0] % 40];
  let n = 0;
  for (const byte of value.subarray(1)) {
    n = n * 128 + (byte & 0x7f);
    if (!(byte & 0x80)) {
      parts.push(n);
      n = 0;
    }
  }
  return parts.join('.');
}

const STRING_DECODERS: Record<number, (v: Uint8Array) => string> = {
  0x0c: (v) => new TextDecoder().decode(v), // UTF8String
  0x1e: (v) => new TextDecoder('utf-16be').decode(v), // BMPString
};
const readString = (node: Node) =>
  (STRING_DECODERS[node.tag] ?? ((v: Uint8Array) => String.fromCharCode(...v)))(node.value);

/** UTCTime `YYMMDDHHMMSSZ` or GeneralizedTime `YYYYMMDDHHMMSSZ` → `YYYY-MM-DD`. */
function readDate(node: Node) {
  const raw = readString(node);
  const full = node.tag === 0x17 ? `${Number(raw.slice(0, 2)) < 50 ? '20' : '19'}${raw}` : raw;
  return `${full.slice(0, 4)}-${full.slice(4, 6)}-${full.slice(6, 8)}`;
}

const ATTRIBUTES: Record<string, string> = {
  '2.5.4.3': 'CN',
  '2.5.4.10': 'O',
  '1.2.860.3.16.1.1': 'INN',
  '1.2.860.3.16.1.2': 'PINFL',
};

/** Name ::= SEQUENCE OF SET OF { type OID, value } */
function readName(name: Node) {
  const fields: Record<string, string> = {};
  for (const set of name.children)
    for (const pair of set.children) {
      const [type, value] = pair.children;
      const key = type?.tag === 0x06 ? ATTRIBUTES[readOid(type.value)] : undefined;
      if (key && value) fields[key] = readString(value);
    }
  return fields;
}

/** TBSCertificate: [0] version, serial, signature algorithm, issuer, validity, subject, … */
function findCertificates(node: Node, out: Node[] = []) {
  const [version] = node.children;
  if (node.tag === 0x30 && version?.tag === 0xa0 && node.children.length >= 6) out.push(node);
  else node.children.forEach((child) => findCertificates(child, out));
  return out;
}

export function readPkcs7(pkcs7: string): { certificate: Certificate; bytes: Uint8Array } | null {
  try {
    const bytes = Uint8Array.from(atob(pkcs7), (c) => c.charCodeAt(0));
    const root: Node[] = [];
    readNodes(bytes, 0, bytes.length, root);
    // the signer's certificate is the one carrying an INN or PINFL; the rest are CAs
    for (const tbs of findCertificates(root[0])) {
      const subject = readName(tbs.children[5]);
      if (!subject.INN && !subject.PINFL) continue;
      const validTo = readDate(tbs.children[4].children[1]);
      return {
        bytes,
        certificate: {
          id: `pkcs7-${subject.PINFL ?? subject.INN}`,
          holder: (subject.CN ?? '').toUpperCase(),
          kind: subject.INN ? 'director' : 'individual',
          orgName: subject.O ? subject.O.toUpperCase() : null,
          inn: subject.INN ?? null,
          pinflMasked: subject.PINFL ? `${subject.PINFL.slice(0, 4)}*****` : null,
          validTo,
          expired: dayjs(validTo).endOf('day').isBefore(dayjs()),
        },
      };
    }
    return null;
  } catch {
    return null;
  }
}

/** Whether the attached content holds `text` (the challenge E-IMZO signed). */
export function pkcs7Contains(bytes: Uint8Array, text: string) {
  const needle = new TextEncoder().encode(text);
  outer: for (let i = 0; i + needle.length <= bytes.length; i++) {
    for (let j = 0; j < needle.length; j++) if (bytes[i + j] !== needle[j]) continue outer;
    return true;
  }
  return false;
}
