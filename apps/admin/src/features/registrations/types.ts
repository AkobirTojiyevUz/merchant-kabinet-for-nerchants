import type { Channel, ISODate } from '@/shared/types/domain';

/** Registration step the applicant stopped at. */
export type RegistrationStep = 'link' | 'eds' | 'data';

/** Filter groups on the page; `terms` — no terminals were found by the INN. */
export type RegistrationReasonGroup = 'eds' | 'link' | 'data' | 'terms';

export const REGISTRATION_REASON_GROUPS: readonly RegistrationReasonGroup[] = [
  'eds',
  'link',
  'data',
  'terms',
];

export type RegistrationIssue =
  | 'key_not_found'
  | 'certificate_expired'
  | 'link_not_opened'
  | 'phone_unconfirmed'
  | 'name_taken'
  | 'no_terminals';

export interface UnfinishedRegistration {
  id: string;
  name: string;
  inn: string;
  phone: string;
  channel: Channel;
  ownerName: string | null;
  step: RegistrationStep;
  group: RegistrationReasonGroup;
  issue: RegistrationIssue;
  issueParams: { attempts: string; days: string; name: string };
  startedAt: ISODate;
  /** The SMS reminder goes out at most once a day. */
  remindedToday: boolean;
}
