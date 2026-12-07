import { Tooltip, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import type {
  CategoryAcceptance,
  CategoryInstallment,
  CategoryRisk,
  MerchantSubcategory,
} from '../domain/merchantCategories';
import type { Tone } from '../tokens/semantic';
import { Pill } from './StatusBadge';

type PolicyValue = {
  risk: CategoryRisk;
  acceptance: CategoryAcceptance;
  installment: CategoryInstallment;
};
type PolicyKind = keyof PolicyValue;

const TONES: { [K in PolicyKind]: Record<PolicyValue[K], Tone> } = {
  risk: { low: 'neutral', medium: 'warning', high: 'danger' },
  acceptance: { allowed: 'success', review: 'warning', forbidden: 'danger' },
  installment: { full: 'success', short: 'info', none: 'neutral' },
};

/** The value most subcategories have: in a long table it stays plain text so the exceptions stand out. */
const USUAL: { [K in PolicyKind]: PolicyValue[K] } = {
  risk: 'low',
  acceptance: 'allowed',
  installment: 'full',
};

const HINTED = new Set<string>(['review', 'forbidden', 'full', 'short', 'none']);

interface Props<K extends PolicyKind> {
  kind: K;
  value: PolicyValue[K];
  /** Render the usual value as muted text instead of a pill (tables). */
  quiet?: boolean;
}

/** Risk, acceptance status or installment availability of a merchant subcategory. */
export function CategoryPolicy<K extends PolicyKind>({ kind, value, quiet }: Props<K>) {
  const { t } = useTranslation('ui');
  const label = t(`category.${kind}.${value}` as never);
  const hint = kind !== 'risk' && HINTED.has(value) ? t(`category.hint.${value}` as never) : undefined;

  const content =
    quiet && value === USUAL[kind] ? (
      <Typography.Text type="secondary">{label}</Typography.Text>
    ) : (
      <Pill tone={TONES[kind][value]} plain={kind !== 'acceptance'}>
        {label}
      </Pill>
    );
  return hint ? <Tooltip title={hint}>{content}</Tooltip> : content;
}

/** One-line consequence of picking a subcategory, for form hints. */
export function useCategoryHint() {
  const { t } = useTranslation('ui');
  return (subcategory: Pick<MerchantSubcategory, 'acceptance' | 'installment'>) =>
    subcategory.acceptance === 'allowed'
      ? t(`category.hint.${subcategory.installment}`)
      : t(`category.hint.${subcategory.acceptance}`);
}
