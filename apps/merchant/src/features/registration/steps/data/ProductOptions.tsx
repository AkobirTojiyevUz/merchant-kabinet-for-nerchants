import { useQuery } from '@tanstack/react-query';
import { Pill } from '@uzcard/ui';
import { Checkbox, Flex, Form, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { PRODUCTS, type ProductCode } from '@/shared/types/domain';
import { registrationQueries } from '../../api';
import type { RegistrationForm, RegistrationKind } from '../../types';
import styles from '../../registration.module.css';

interface Props {
  kind: RegistrationKind;
  eligibleTerminals: number;
  inn: string;
}

/** «Продукты · принимаете оферту каждого выбранного» — one card per product. */
export function ProductOptions({ kind, eligibleTerminals, inn }: Props) {
  const { t } = useTranslation(['registration', 'common']);
  const form = Form.useFormInstance<RegistrationForm>();
  const selected = Form.useWatch('products', form) ?? [];
  const { data: tariff } = useQuery(registrationQueries.tariff());

  const lockedOn = (code: ProductCode) => kind === 'islamic' && code === 'islamic';
  const toggle = (code: ProductCode, on: boolean) =>
    form.setFieldValue('products', on ? [...selected, code] : selected.filter((p) => p !== code));

  const description = (code: ProductCode) =>
    code === 'uzcard'
      ? t('products.uzcardText', {
          rate: tariff?.ratePercent ?? '—',
          pos: tariff?.terms.pos.join(', ') ?? '',
          qr: tariff?.terms.qr.join(` ${t('facts.and')} `) ?? '',
        })
      : t('products.islamicText');

  const badge = (code: ProductCode) =>
    code === 'uzcard'
      ? t('products.main')
      : lockedOn(code)
        ? t('products.alreadyOn')
        : t('products.ownOffer');

  return (
    <Flex vertical gap={8}>
      <Form.Item name="products" hidden noStyle>
        <Checkbox.Group />
      </Form.Item>
      {PRODUCTS.map((code) => {
        const on = selected.includes(code);
        return (
          <label key={code} className={`${styles.option} ${on ? styles.optionOn : ''}`}>
            <Checkbox
              checked={on}
              disabled={lockedOn(code)}
              onChange={(e) => toggle(code, e.target.checked)}
            />
            <Flex vertical gap={4} style={{ flex: 1 }}>
              <Flex justify="space-between" gap={8} wrap>
                <Typography.Text strong>{t(`common:product.${code}`)}</Typography.Text>
                <Pill tone={code === 'uzcard' ? 'info' : 'neutral'} plain>
                  {badge(code)}
                </Pill>
              </Flex>
              <span className={styles.hint}>{description(code)}</span>
            </Flex>
          </label>
        );
      })}
      <div className={styles.tile}>
        <Typography.Text strong>
          {t('products.terminalsFound', { count: eligibleTerminals, inn })}
        </Typography.Text>
        <div className={styles.hint}>{t('products.terminalsLater')}</div>
      </div>
    </Flex>
  );
}
