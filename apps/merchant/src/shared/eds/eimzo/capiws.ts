/**
 * Transport to the E-IMZO desktop application (CAPIWS) — the typed, promise-based
 * counterpart of the vendor's `e-imzo.js`. Every call opens a WebSocket to the local
 * E-IMZO, sends one JSON command and closes on the first answer.
 *
 * https://github.com/qo0p/e-imzo-doc — section 1.
 */

/** E-IMZO listens on TLS for pages served over https and on plain ws otherwise. */
const endpoint = () =>
  `${window.location.protocol === 'https:' ? 'wss://127.0.0.1:64443' : 'ws://127.0.0.1:64646'}/service/cryptapi`;

/** Answers longer than this mean E-IMZO is stuck; the password window has no time limit, so be generous. */
const TIMEOUT_MS = 5 * 60_000;

/** Calls that never wait for the user (version, API-KEY, key list) get this much. */
export const QUICK_TIMEOUT_MS = 60_000;

export interface CapiwsAnswer {
  success: boolean;
  reason?: string;
  [field: string]: unknown;
}

/** The socket could not be opened or closed abnormally — E-IMZO is not running or not installed. */
export class CapiwsConnectionError extends Error {
  constructor(readonly closeCode: number | null) {
    super(`E-IMZO connection failed${closeCode ? ` (${closeCode})` : ''}`);
    this.name = 'CapiwsConnectionError';
  }
}

/** E-IMZO answered `success: false`; `reason` is its own (Russian) message. */
export class CapiwsCallError extends Error {
  constructor(readonly reason: string) {
    super(reason);
    this.name = 'CapiwsCallError';
  }
}

/** E-IMZO accepted the connection but did not answer in time — it is busy or waiting on a window of its own. */
export class CapiwsTimeoutError extends Error {
  constructor() {
    super('E-IMZO did not answer in time');
    this.name = 'CapiwsTimeoutError';
  }
}

function send<T extends CapiwsAnswer>(command: object, timeoutMs = TIMEOUT_MS): Promise<T> {
  return new Promise((resolve, reject) => {
    if (!('WebSocket' in window)) {
      reject(new CapiwsConnectionError(null));
      return;
    }
    let socket: WebSocket;
    try {
      socket = new WebSocket(endpoint());
    } catch {
      reject(new CapiwsConnectionError(null));
      return;
    }
    let settled = false;
    let opened = false;
    const timer = window.setTimeout(() => {
      settled = true;
      socket.close();
      reject(opened ? new CapiwsTimeoutError() : new CapiwsConnectionError(null));
    }, timeoutMs);

    socket.onopen = () => {
      opened = true;
      socket.send(JSON.stringify(command));
    };
    socket.onmessage = (event: MessageEvent<string>) => {
      settled = true;
      window.clearTimeout(timer);
      socket.close();
      let answer: T;
      try {
        answer = JSON.parse(event.data) as T;
      } catch {
        reject(new CapiwsCallError('E-IMZO sent an unreadable answer'));
        return;
      }
      if (answer.success) resolve(answer);
      else reject(new CapiwsCallError(answer.reason ?? 'E-IMZO error'));
    };
    socket.onclose = (event) => {
      window.clearTimeout(timer);
      if (settled) return;
      // closed politely but without an answer: E-IMZO is there, the call still has to end
      reject(event.code === 1000 ? new CapiwsTimeoutError() : new CapiwsConnectionError(event.code));
    };
  });
}

export const capiws = {
  version: () => send<CapiwsAnswer & { major: string; minor: string }>({ name: 'version' }, QUICK_TIMEOUT_MS),
  /** Flat list `[domain, key, domain, key, …]`; E-IMZO picks the pair for the page's host. */
  apikey: (domainsAndKeys: string[]) => send({ name: 'apikey', arguments: domainsAndKeys }, QUICK_TIMEOUT_MS),
  call: <T extends CapiwsAnswer>(plugin: string, name: string, args?: unknown[], timeoutMs?: number) =>
    send<T>({ plugin, name, ...(args && { arguments: args }) }, timeoutMs),
};
