import { checkPassword, isCompletePhone } from '@uzcard/ui';
import type { RegistrationForm, RegistrationKind } from '../types';
import { EMAIL_PATTERN, LOGIN_PATTERN } from './names';

export type MissingField = 'name' | 'brand' | 'category' | 'phone' | 'email' | 'credentials';
export type Blocker = 'missing' | 'phone' | 'offers';

interface Checks {
  kind: RegistrationKind;
  nameAvailable: boolean | undefined;
  loginAvailable: boolean | undefined;
  phoneVerified: boolean;
  /** A signed or approved application: only the login, the password and the offer are left. */
  finishOnly?: boolean;
}

/** What is still missing before «Зарегистрироваться» unlocks, in the order the hint reports it. */
export function readiness(values: Partial<RegistrationForm>, checks: Checks) {
  const needsForm = !checks.finishOnly && checks.kind !== 'islamic';
  const name = values.name?.trim() ?? '';
  const credentials =
    LOGIN_PATTERN.test(values.login ?? '') &&
    checks.loginAvailable === true &&
    checkPassword(values.password ?? '', values.confirm ?? '').valid;

  const missing: MissingField[] = needsForm
    ? [
        ...(name.length < 2 || checks.nameAvailable === false ? (['name'] as const) : []),
        ...(values.brand?.trim() ? [] : (['brand'] as const)),
        ...(values.category ? [] : (['category'] as const)),
        ...(isCompletePhone(values.phone ?? '') ? [] : (['phone'] as const)),
        ...(EMAIL_PATTERN.test(values.email ?? '') ? [] : (['email'] as const)),
        ...(credentials ? [] : (['credentials'] as const)),
      ]
    : checks.finishOnly && !credentials
      ? ['credentials']
      : [];

  const blocker: Blocker | null = missing.length
    ? 'missing'
    : needsForm && !checks.phoneVerified
      ? 'phone'
      : !values.accepted
        ? 'offers'
        : null;

  return { missing, blocker, needsForm };
}
