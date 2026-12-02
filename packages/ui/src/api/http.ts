import axios, { type AxiosError, type AxiosInstance, type AxiosResponse } from 'axios';
import i18n from 'i18next';

interface ErrorBody {
  code?: string;
  message?: string;
  /** Field-level details, e.g. `{ attemptsLeft: 3 }` */
  details?: Record<string, unknown>;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: Record<string, unknown>;

  constructor(status: number, code: string, message: string, details: Record<string, unknown> = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface TokenStore {
  get: () => string | null;
  set: (token: string) => void;
  clear: () => void;
  expire: () => void;
  onExpire: (listener: () => void) => () => void;
}

/** sessionStorage-backed token holder; one per app so cabinets don't share sessions. */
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

/** Axios instance with auth header, language header and normalised errors. */
export function createHttp(baseURL: string, tokens: TokenStore): AxiosInstance {
  const http = axios.create({ baseURL, timeout: 20_000 });

  http.interceptors.request.use((config) => {
    const token = tokens.get();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    config.headers['Accept-Language'] = i18n.language;
    return config;
  });

  http.interceptors.response.use(undefined, (error: AxiosError<ErrorBody>) => {
    const status = error.response?.status ?? 0;
    const body = error.response?.data;
    if (status === 401 && tokens.get()) tokens.expire();
    return Promise.reject(
      new ApiError(
        status,
        body?.code ?? (status ? 'http_error' : 'network_error'),
        body?.message ?? error.message,
        body?.details,
      ),
    );
  });

  return http;
}

export const unwrap = <T>(request: Promise<AxiosResponse<T>>): Promise<T> => request.then((res) => res.data);
