import { checkPassword, isCompletePhone } from '@uzcard/ui';
import type { RegistrationForm } from '../types';
import { EMAIL_PATTERN, LOGIN_PATTERN } from './names';

/** Required fields in the order they stand on the page; `code` is the SMS code of the phone. */
export const COMPANY_FIELDS = ['name', 'brand', 'category'] as const;
export const CONTACT_FIELDS = ['phone', 'code', 'email'] as const;
export const CREDENTIAL_FIELDS = ['login', 'password', 'confirm'] as const;

export type FormField =
  (typeof COMPANY_FIELDS)[number] | (typeof CONTACT_FIELDS)[number] | (typeof CREDENTIAL_FIELDS)[number];
export type RequiredField = FormField | 'accepted';

export interface Availability {
  available: boolean | undefined;
  checking: boolean;
}

interface Checks {
  name: Availability;
  login: Availability;
  phoneVerified: boolean;
}

const free = ({ available, checking }: Availability) => !checking && available !== false;

/** Which of `fields` still stop the registration, in page order. */
export function missingFields<F extends RequiredField>(
  fields: readonly F[],
  values: Partial<RegistrationForm>,
  checks: Checks,
): F[] {
  const { results } = checkPassword(values.password ?? '', values.confirm ?? '');
  const done: Record<RequiredField, boolean> = {
    name: (values.name?.trim().length ?? 0) >= 2 && free(checks.name),
    brand: !!values.brand?.trim(),
    category: !!values.category,
    phone: isCompletePhone(values.phone ?? ''),
    code: checks.phoneVerified,
    email: EMAIL_PATTERN.test(values.email?.trim() ?? ''),
    login: LOGIN_PATTERN.test(values.login ?? '') && free(checks.login),
    password: results.minLength && results.lettersDigits && results.uppercase,
    confirm: results.match,
    accepted: !!values.accepted,
  };
  return fields.filter((field) => !done[field]);
}
