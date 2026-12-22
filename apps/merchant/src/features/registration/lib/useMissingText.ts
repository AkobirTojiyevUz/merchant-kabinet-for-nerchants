import { useTranslation } from 'react-i18next';
import type { TaxIdType } from '@/shared/taxId';
import type { MissingField } from './readiness';

/** «company name, phone»: what is still to be filled in; the name is the entrepreneur's for a PINFL. */
export function useMissingText(context: TaxIdType) {
  const { t } = useTranslation('registration');
  return (fields: MissingField[]) =>
    fields.map((f) => (f === 'name' ? t('missing.name', { context }) : t(`missing.${f}`))).join(', ');
}
