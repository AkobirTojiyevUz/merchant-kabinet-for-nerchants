import {
  delay,
  http,
  HttpResponse,
  type DefaultBodyType,
  type HttpResponseResolver,
  type PathParams,
} from 'msw';

export { merchantCategoryCatalog } from './merchantCategories';

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export const TOKEN_PREFIX = 'mock.';

export const fail = (status: number, code: string, message: string, details?: Record<string, unknown>) =>
  HttpResponse.json({ code, message, details }, { status });

export const noContent = () => new HttpResponse(null, { status: 204 });

export function paginate<T>(items: T[], url: URL, defaultSize = 20): Paginated<T> {
  const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
  const pageSize = Math.min(100, Number(url.searchParams.get('pageSize')) || defaultSize);
  return { items: items.slice((page - 1) * pageSize, page * pageSize), total: items.length, page, pageSize };
}

export const includesText = (haystack: string, needle: string) =>
  haystack.toLowerCase().replace(/\s/g, '').includes(needle.toLowerCase().replace(/\s/g, ''));

/** Error texts in the language the client asked for, like the real backend. */
export const say = (request: Request, text: { ru: string; uz: string }) =>
  request.headers.get('Accept-Language')?.startsWith('uz') ? text.uz : text.ru;

/** Text value of a multipart field; files and missing fields read as an empty string. */
export function textField(form: FormData, key: string) {
  const value = form.get(key);
  return typeof value === 'string' ? value.trim() : '';
}

export const tokenFor = (userId: string) => `${TOKEN_PREFIX}${userId}`;

export function bearerUserId(request: Request): string | undefined {
  const token = request.headers.get('Authorization')?.replace(/^Bearer\s+/, '');
  return token?.startsWith(TOKEN_PREFIX) ? token.slice(TOKEN_PREFIX.length) : undefined;
}

/**
 * Mock backend state persisted in sessionStorage: survives reloads and
 * re-logins within a tab, a new tab starts from the seed.
 */
export function createStore<T extends object>(key: string, seed: () => T) {
  let data: T;
  try {
    const raw = window.sessionStorage.getItem(key);
    data = raw ? (JSON.parse(raw) as T) : seed();
  } catch {
    data = seed();
  }
  return {
    data,
    persist: () => {
      try {
        window.sessionStorage.setItem(key, JSON.stringify(data));
      } catch {
        /* storage full or blocked — keep working in memory */
      }
    },
  };
}

let sequence = Date.now() % 1_000_000;
export const nextId = (prefix: string) => `${prefix}${++sequence}`;
export const now = () => new Date().toISOString();

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';

interface KitOptions<User, Guard> {
  apiUrl: string;
  findUser: (id: string) => User | undefined;
  /** Returns false when the user may not call a route protected by `guard`. */
  allowed: (user: User, guard: Guard) => boolean;
  /** Called after every non-GET request so state changes survive reloads. */
  persist: () => void;
}

/**
 * Builds typed MSW route helpers for an app: authenticated routes with an
 * optional access guard, realistic latency and persisted state.
 */
export function createMockKit<User, Guard>({ apiUrl, findUser, allowed, persist }: KitOptions<User, Guard>) {
  const api = (path: string) => `${apiUrl}${path}`;

  type Info<P extends PathParams> = Parameters<HttpResponseResolver<P, DefaultBodyType>>[0] & { user: User };
  type Resolver<P extends PathParams> = (
    info: Info<P>,
  ) => ReturnType<HttpResponseResolver<P, DefaultBodyType>>;

  const guarded =
    <P extends PathParams>(
      guard: Guard | null,
      resolver: Resolver<P>,
    ): HttpResponseResolver<P, DefaultBodyType> =>
    async (info) => {
      await delay(200 + Math.random() * 350);
      const id = bearerUserId(info.request);
      const user = id ? findUser(id) : undefined;
      if (!user) return fail(401, 'unauthorized', 'Session expired');
      if (guard !== null && !allowed(user, guard)) return fail(403, 'forbidden', 'Forbidden');
      const response = await resolver({ ...info, user });
      if (info.request.method !== 'GET') persist();
      return response;
    };

  const securedRoute =
    (method: Method) =>
    <P extends PathParams = PathParams>(path: string, guard: Guard | null, resolver: Resolver<P>) =>
      http[method]<P>(api(path), guarded(guard, resolver));

  const publicRoute =
    (method: Method) =>
    <P extends PathParams = PathParams>(
      path: string,
      resolver: (
        info: Parameters<HttpResponseResolver<P, DefaultBodyType>>[0],
      ) => ReturnType<HttpResponseResolver<P, DefaultBodyType>>,
    ) =>
      http[method]<P>(api(path), async (info) => {
        await delay(300 + Math.random() * 400);
        const response = await resolver(info);
        if (info.request.method !== 'GET') persist();
        return response;
      });

  const methods = ['get', 'post', 'put', 'patch', 'delete'] as const;
  const build = <F extends (m: Method) => unknown>(factory: F) =>
    Object.fromEntries(methods.map((m) => [m, factory(m)])) as Record<Method, ReturnType<F>>;

  return { api, secured: build(securedRoute), open: build(publicRoute) };
}
