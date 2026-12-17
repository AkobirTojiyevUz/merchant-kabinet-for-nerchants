import axios, {
  AxiosHeaders,
  type AxiosError,
  type AxiosInstance,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import i18n from 'i18next';

/** `error` of the response envelope: `tag` is the key the UI binds texts and logic to. */
export interface ApiErrorBody {
  code?: string;
  /** `<service>.<TAG>`, e.g. `merchant.AUTH_OTP_INVALID`, `common.UNAVAILABLE`. */
  tag?: string;
  /** Server text in the requested language; the UI prefers its own text for a known `tag`. */
  message?: string;
  retryable?: boolean;
  correlationId?: string;
  /** Plain values as strings: `attemptsLeft`, `retryAfter`, `maxBytes`, … */
  params?: Record<string, string>;
  errors?: { field: string; code: string; message?: string }[];
}

/** Every JSON answer of the BFF: `{ success, data, error }`. */
interface Envelope<T = unknown> {
  success: boolean;
  data: T;
  error: ApiErrorBody | null;
}

type FieldError = { field: string; code: string; message?: string };

/** The admin BFF still sends validation fields as JSON text in `params.fields`. */
function fieldsOf(params: Record<string, string>): FieldError[] {
  if (!params.fields) return [];
  try {
    const parsed: unknown = JSON.parse(params.fields);
    return Array.isArray(parsed)
      ? parsed.filter((f): f is FieldError => !!f && typeof f === 'object' && 'field' in f)
      : [];
  } catch {
    return [];
  }
}

export class ApiError extends Error {
  readonly status: number;
  /** `tag` of the server error, or `network_error` / `http_error` when there is no envelope. */
  readonly tag: string;
  readonly params: Record<string, string>;
  readonly fieldErrors: { field: string; code: string; message?: string }[];
  readonly retryable: boolean;
  /** Quote it when reporting a problem to the backend team. */
  readonly correlationId: string | null;

  constructor(status: number, body: ApiErrorBody, fallbackMessage: string) {
    super(body.message || fallbackMessage);
    this.name = 'ApiError';
    this.status = status;
    this.tag = body.tag ?? (status ? 'http_error' : 'network_error');
    this.params = body.params ?? {};
    this.fieldErrors = body.errors?.length ? body.errors : fieldsOf(this.params);
    this.retryable = body.retryable ?? false;
    this.correlationId = body.correlationId ?? null;
  }

  /** `is('AUTH_OTP_INVALID')` or the full `is('merchant.AUTH_OTP_INVALID')`. */
  is(...tags: string[]) {
    return tags.some((tag) => this.tag === tag || this.tag.endsWith(`.${tag}`));
  }
}

export interface TokenStore {
  get: () => string | null;
  set: (token: string) => void;
  clear: () => void;
  expire: () => void;
  onExpire: (listener: () => void) => () => void;
}

/** sessionStorage-backed access token holder; one per app so cabinets don't share sessions. */
export function createTokenStore(key: string): TokenStore {
  const listeners = new Set<() => void>();
  const storage = () => {
    try {
      return window.sessionStorage;
    } catch {
      return null;
    }
  };

  const store: TokenStore = {
    get: () => storage()?.getItem(key) ?? null,
    set: (token) => storage()?.setItem(key, token),
    clear: () => storage()?.removeItem(key),
    expire() {
      store.clear();
      listeners.forEach((fn) => fn());
    },
    onExpire(fn) {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
  };
  return store;
}

export interface HttpOptions {
  /**
   * Path that trades the HttpOnly refresh cookie for a new access token (`{ accessToken }`).
   * Without it a 401 simply ends the session.
   */
  refreshPath?: string;
  /** Requests that must not trigger a refresh on 401 (sign-in, the refresh itself). */
  noRefresh?: RegExp;
  /** Hook for app-specific reshaping of `data` (after the envelope is opened). */
  transformData?: (data: unknown) => unknown;
}

const WRITE_METHODS = new Set(['post', 'put', 'patch', 'delete']);

/** Token answer of sign-in and refresh: the cabinet BFF names it in camelCase, the admin BFF in snake_case. */
export interface AccessTokenBody {
  accessToken?: string;
  access_token?: string;
}

export const accessTokenOf = (body: AccessTokenBody | null | undefined) =>
  body?.accessToken ?? body?.access_token ?? null;

const isEnvelope = (body: unknown): body is Envelope =>
  !!body && typeof body === 'object' && 'success' in body && ('data' in body || 'error' in body);

/** File requests (`responseType: 'blob'`) get their JSON error envelope as a Blob. */
async function errorBodyOf(data: unknown): Promise<ApiErrorBody | undefined> {
  let body = data;
  if (body instanceof Blob) {
    try {
      body = JSON.parse(await body.text());
    } catch {
      return undefined;
    }
  }
  if (isEnvelope(body)) return body.error ?? undefined;
  return body && typeof body === 'object' ? body : undefined;
}

const newKey = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`;

type RetriableConfig = InternalAxiosRequestConfig & { _refreshed?: boolean };

/**
 * Axios instance for a BFF: opens the `{ success, data, error }` envelope, adds the bearer token,
 * language, CSRF and `Idempotency-Key` headers, renews the access token from the refresh cookie
 * on 401 and repeats the request once (with the same idempotency key).
 */
export function createHttp(baseURL: string, tokens: TokenStore, options: HttpOptions = {}): AxiosInstance {
  const http = axios.create({
    baseURL,
    timeout: 20_000,
    withCredentials: true,
    xsrfCookieName: 'XSRF-TOKEN',
    xsrfHeaderName: 'X-CSRF-Token',
  });

  let refreshing: Promise<string | null> | null = null;

  /** One refresh at a time: parallel 401s wait for the same answer. */
  const refresh = () => {
    if (!options.refreshPath) return Promise.resolve(null);
    refreshing ??= http
      .post<AccessTokenBody>(options.refreshPath, undefined, { headers: { Authorization: '' } })
      .then(
        (res) => {
          const token = accessTokenOf(res.data);
          if (!token) return null;
          tokens.set(token);
          return token;
        },
        () => null,
      )
      .finally(() => {
        refreshing = null;
      });
    return refreshing;
  };

  http.interceptors.request.use((config) => {
    const token = tokens.get();
    if (token && config.headers.Authorization === undefined) config.headers.Authorization = `Bearer ${token}`;
    if (!config.headers.Authorization) delete config.headers.Authorization;
    config.headers['Accept-Language'] = i18n.language;
    // A retried request keeps its key: the server answers it with the first result.
    if (WRITE_METHODS.has(config.method ?? '') && !config.headers['Idempotency-Key'])
      config.headers['Idempotency-Key'] = newKey();
    return config;
  });

  http.interceptors.response.use(
    (res: AxiosResponse) => {
      if (!isEnvelope(res.data)) return res;
      if (!res.data.success) {
        throw new ApiError(res.status, res.data.error ?? {}, 'Request failed');
      }
      const data = res.data.data;
      res.data = options.transformData ? options.transformData(data) : data;
      return res;
    },
    async (error: AxiosError) => {
      if (error instanceof ApiError) throw error;
      const status = error.response?.status ?? 0;
      const config = error.config as RetriableConfig | undefined;
      const url = config?.url ?? '';
      // Sign-in answers 401 for a wrong password, the refresh call for a dead cookie: not a lost session.
      const sessionCall = url !== options.refreshPath && !options.noRefresh?.test(url);

      if (status === 401 && config && sessionCall) {
        const token = config._refreshed ? null : await refresh();
        if (token) {
          config._refreshed = true;
          config.headers = AxiosHeaders.from(config.headers);
          config.headers.Authorization = `Bearer ${token}`;
          return http.request(config);
        }
        tokens.expire();
      }

      throw new ApiError(status, (await errorBodyOf(error.response?.data)) ?? {}, error.message);
    },
  );

  Object.assign(http, { refreshSession: refresh });
  return http;
}

/** Trades the refresh cookie for an access token, e.g. when a new tab opens. Null — no session. */
export const refreshSession = (http: AxiosInstance): Promise<string | null> =>
  (http as AxiosInstance & { refreshSession?: () => Promise<string | null> }).refreshSession?.() ??
  Promise.resolve(null);

export const unwrap = <T>(request: Promise<AxiosResponse<T>>): Promise<T> => request.then((res) => res.data);
