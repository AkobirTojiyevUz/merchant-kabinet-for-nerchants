import type { FormInstance } from 'antd';
import i18n from 'i18next';
import { ApiError } from './http';

/**
 * `role_ids.0` → `['role_ids']`: list positions point inside one form field, which is marked whole.
 * `query.q` and other paths that name no form field are ignored by the form.
 */
const pathOf = (field: string) => field.split('.').filter((part) => !/^\d+$/.test(part));

/**
 * Puts the server's field errors (`error.errors[] = [{ field, code }]`) under the form fields they
 * name. Returns whether any field of the form was marked, so the caller can skip a second toast.
 * Codes: REQUIRED, TOO_SHORT, TOO_LONG, INVALID_FORMAT, OUT_OF_RANGE, INVALID.
 */
export function applyFieldErrors(form: FormInstance, error: unknown): boolean {
  if (!(error instanceof ApiError) || !error.fieldErrors.length) return false;
  const known = new Set(
    form
      .getFieldsError()
      .map(({ name }) => name.join('.'))
      .filter(Boolean),
  );
  const fields = error.fieldErrors
    .map(({ field, code, message }) => ({ name: pathOf(field), code, message }))
    .filter(({ name }) => known.has(name.join('.')))
    .map(({ name, code, message }) => ({
      name,
      errors: [i18n.t(`ui:fieldError.${code}`, { defaultValue: message || i18n.t('ui:fieldError.INVALID') })],
    }));
  form.setFields(fields);
  return fields.length > 0;
}
