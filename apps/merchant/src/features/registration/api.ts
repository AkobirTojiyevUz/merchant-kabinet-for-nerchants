import { queryOptions } from '@tanstack/react-query';
import { unwrap } from '@uzcard/ui';
import { env } from '@/config/env';
import { http } from '@/shared/api';
import type {
  AgentContext,
  AgentLink,
  ApplicationDocument,
  ApplicationInput,
  CompletePayload,
  CompleteResult,
  DeclineReason,
  KeyTag,
  OtpSent,
  PlatformOffer,
  RegistrationSession,
  Tariff,
} from './types';

const agentBody = (agent: AgentContext | null) =>
  !agent ? {} : 'token' in agent ? { agentToken: agent.token } : { agentLinkCode: agent.code };

export const registrationApi = {
  tariff: () => unwrap(http.get<Tariff>('/tariffs/public')),
  /** Keyed by the number of the key: STIR of an organisation, PINFL of a sole proprietor. */
  keyTags: (agentToken?: string) =>
    unwrap(http.get<Record<string, KeyTag>>('/registration/key-tags', { params: { agentToken } })),
  /** Public: who sent the link (404 not found, 422 expired). */
  agentLink: (token: string) =>
    unwrap(http.get<AgentLink>(`/registration/agent-links/${encodeURIComponent(token)}`)),
  platformOffer: () => unwrap(http.get<PlatformOffer>('/registration/platform-offer')),
  /**
   * `pkcs7` signs an E-IMZO-SERVER challenge; requisites come from its certificate.
   * An open application of the same person is returned instead of a new one — also an approved one,
   * which then only needs the login. A refused agent link uses the challenge up: sign a new one.
   */
  start: (pkcs7: string, agent: AgentContext | null) =>
    unwrap(http.post<RegistrationSession>('/registration/sessions', { pkcs7, ...agentBody(agent) })),
  session: (id: string) => unwrap(http.get<RegistrationSession>(`/registration/sessions/${id}`)),
  nameAvailable: (name: string) =>
    unwrap(http.get<{ available: boolean }>('/registration/name-availability', { params: { name } })),
  loginAvailable: (login: string) =>
    unwrap(http.get<{ available: boolean }>('/registration/login-availability', { params: { login } })),
  sendOtp: (id: string, phone: string) =>
    unwrap(http.post<OtpSent>(`/registration/sessions/${id}/otp/send`, { phone })),
  verifyOtp: (id: string, phone: string, code: string) =>
    unwrap(http.post<void>(`/registration/sessions/${id}/otp/verify`, { phone, code })),
  /** Saves the form into the application and returns the document the director signs. */
  signingDocument: (id: string, input: ApplicationInput) =>
    unwrap(http.post<ApplicationDocument>(`/registration/sessions/${id}/signing-document`, input)),
  /** No token in the answer: the new owner signs in with the login and password right after. */
  complete: (id: string, payload: CompletePayload) =>
    unwrap(http.post<CompleteResult>(`/registration/sessions/${id}/complete`, payload)),
  decline: (id: string, reason: DeclineReason) =>
    unwrap(http.post<void>(`/registration/sessions/${id}/decline`, { reason })),
  callback: (storeName: string, phone: string) =>
    unwrap(http.post<{ id: string }>('/callback-requests', { storeName, phone })),
};

/** Public inline PDF, opened by the browser itself: a plain link works on phones and with popups blocked. */
export const platformOfferUrl = (offer: PlatformOffer, language: string) => {
  const lang = offer.languages.includes(language) ? language : offer.languages[0];
  return `${env.apiUrl}/registration/platform-offer/${encodeURIComponent(offer.id)}.pdf${lang ? `?lang=${lang}` : ''}`;
};

export const registrationKeys = {
  session: (id: string) => ['registration', 'session', id] as const,
};

/** An application under operator review changes on its own; others only when the user acts. */
const REVIEW_POLL_MS = 30_000;

export const registrationQueries = {
  tariff: () => queryOptions({ queryKey: ['tariff'], queryFn: registrationApi.tariff, staleTime: Infinity }),
  keyTags: (agentToken?: string) =>
    queryOptions({
      queryKey: ['registration', 'key-tags', agentToken ?? null],
      queryFn: () => registrationApi.keyTags(agentToken),
      staleTime: Infinity,
    }),
  platformOffer: () =>
    queryOptions({ queryKey: ['registration', 'platform-offer'], queryFn: registrationApi.platformOffer }),
  /** Read once: the link is checked again when the session starts. */
  agentLink: (token: string) =>
    queryOptions({
      queryKey: ['registration', 'agent-link', token],
      queryFn: () => registrationApi.agentLink(token),
      staleTime: Infinity,
      retry: false,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    }),
  session: (id: string) =>
    queryOptions({
      queryKey: registrationKeys.session(id),
      queryFn: () => registrationApi.session(id),
      refetchInterval: (query) => (query.state.data?.status === 'review' ? REVIEW_POLL_MS : false),
    }),
  availability: (kind: 'name' | 'login', value: string) =>
    queryOptions({
      queryKey: ['registration', `${kind}-availability`, value],
      queryFn: () =>
        kind === 'name' ? registrationApi.nameAvailable(value) : registrationApi.loginAvailable(value),
      enabled: value.length > 0,
      staleTime: 60_000,
    }),
};
