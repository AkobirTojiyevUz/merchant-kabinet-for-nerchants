import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TaxIdType } from '@/shared/taxId';
import type { RegistrationForm } from '../types';
import type { RequiredField } from './readiness';

/** Brings a required field to the middle of the screen and puts the cursor in it. */
export function goToField(field: RequiredField) {
  const box = document.querySelector<HTMLElement>(`[data-field="${field}"]`);
  if (!box) return;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  box.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
  const target = box.querySelector<HTMLElement>('input:not(:disabled), button:not(:disabled)');
  if (target) target.focus({ preventScroll: true });
  // no code can be asked for until the number is complete
  else if (field === 'code') goToField('phone');
}

export interface FieldErrors {
  /** What is wrong with the field; undefined while it is fine or it is too early to say. */
  errorOf: (field: RequiredField) => string | undefined;
  /** The user left the field: from now on a wrong value in it is said at once. */
  leave: (field: RequiredField) => void;
}

/**
 * An untouched form shows no errors. A filled-in field is checked when the user leaves it, the empty
 * ones only when they press the submit button — which then leads to the first of them.
 */
export function useFieldErrors(
  values: Partial<RegistrationForm>,
  missing: RequiredField[],
  context: TaxIdType,
): FieldErrors & { attempt: () => boolean } {
  const { t } = useTranslation(['registration', 'ui']);
  const [attempted, setAttempted] = useState(false);
  const [left, setLeft] = useState<ReadonlySet<RequiredField>>(new Set());

  const message = (field: RequiredField) => {
    switch (field) {
      case 'name':
        return values.name?.trim() ? t('data.name.short') : t('data.name.empty', { context });
      case 'brand':
        return t('data.brand.empty');
      case 'category':
        return t('data.category.empty');
      case 'phone':
        return t('data.phoneEmpty');
      case 'code':
        return t('data.codeNeeded');
      case 'email':
        return values.email?.trim() ? t('ui:form.emailInvalid') : t('data.emailEmpty');
      case 'login':
        return t(values.login ? 'data.login.rule' : 'data.login.empty');
      case 'password':
        return t(values.password ? 'data.passwordWeak' : 'data.passwordEmpty');
      case 'confirm':
        return t(values.confirm ? 'data.confirmDiffers' : 'data.confirmEmpty');
      case 'accepted':
        return t('hint.offers');
    }
  };

  const filled = (field: RequiredField) => field !== 'code' && !!values[field];

  return {
    errorOf: (field) =>
      missing.includes(field) && (attempted || (left.has(field) && filled(field)))
        ? message(field)
        : undefined,
    leave: (field) => setLeft((prev) => (prev.has(field) ? prev : new Set(prev).add(field))),
    attempt: () => {
      setAttempted(true);
      if (!missing.length) return true;
      // after the messages are on the page, so the field is centred where it will stay
      requestAnimationFrame(() => goToField(missing[0]));
      return false;
    },
  };
}
