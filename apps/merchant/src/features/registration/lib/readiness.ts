import { checkPassword, isCompletePhone } from '@uzcard/ui';
import type { RegistrationForm, RegistrationKind } from '../types';
import { EMAIL_PATTERN, LOGIN_PATTERN } from './names';

export type MissingField = 'name' | 'category' | 'phone' | 'email' | 'credentials';
export type Blocker = 'products' | 'missing' | 'phone' | 'offers';

interface Checks {
  kind: RegistrationKind;
  nameAvailable: boolean | undefined;
  loginAvailable: boolean | undefined;
  phoneVerified: boolean;
}

/** What is still missing before «Зарегистрироваться» unlocks, in the order the hint reports it. */
export function readiness(values: Partial<RegistrationForm>, checks: Checks) {
  const needsForm = checks.kind !== 'islamic';
  const name = values.name?.trim() ?? '';
  const login = values.login ?? '';

  const missing: MissingField[] = needsForm
    ? [
        ...(name.length < 2 || checks.nameAvailable === false ? (['name'] as const) : []),
        ...(values.category ? [] : (['category'] as const)),
        ...(isCompletePhone(values.phone ?? '') ? [] : (['phone'] as const)),
        ...(EMAIL_PATTERN.test(values.email ?? '') ? [] : (['email'] as const)),
        ...(LOGIN_PATTERN.test(login) &&
        checks.loginAvailable === true &&
        checkPassword(values.password ?? '', values.confirm ?? '').valid
          ? []
          : (['credentials'] as const)),
      ]
    : [];

  const needsProducts = checks.kind !== 'noTerminals';
  const blocker: Blocker | null =
    needsProducts && !values.products?.length
      ? 'products'
      : missing.length
        ? 'missing'
        : needsForm && !checks.phoneVerified
          ? 'phone'
          : !values.accepted
            ? 'offers'
            : null;

  return { missing, blocker, needsForm, needsProducts };
}
