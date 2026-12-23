import { useQuery } from '@tanstack/react-query';
import { findSubcategory, useCategoryHint, useLocalizedName } from '@uzcard/ui';
import { Cascader, Flex, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { categoryQueries } from './api';

interface Props {
  /** Given by the form, so a click on the label opens the field. */
  id?: string;
  /** Subcategory key, e.g. `electronics.mobile_phones`. */
  value?: string;
  onChange?: (key: string) => void;
  disabled?: boolean;
  /** Shown under the field while the value is still the one the server suggested. */
  suggestedNote?: string;
}

/**
 * Category → subcategory picker for forms. The merchant only chooses the business;
 * the MCC and what it means for acceptance and installments are shown, not typed.
 */
export function CategorySelect({ id, value, onChange, disabled, suggestedNote }: Props) {
  const { t } = useTranslation('common');
  const localized = useLocalizedName();
  const hintOf = useCategoryHint();
  const query = useQuery(categoryQueries.list());
  const groups = query.data ?? [];
  const found = value ? findSubcategory(groups, value) : undefined;

  const options = groups.map((group) => ({
    value: group.key,
    label: localized(group.name),
    children: group.subcategories.map((s) => ({
      value: s.key,
      label:
        s.acceptance === 'forbidden'
          ? `${localized(s.name)} — ${t('categoryPicker.forbidden')}`
          : localized(s.name),
      disabled: s.acceptance === 'forbidden',
    })),
  }));

  return (
    <Flex vertical gap={6}>
      <Cascader
        id={id}
        value={found ? [found.group.key, found.subcategory.key] : undefined}
        options={options}
        onChange={(path) => {
          const key = path?.[path.length - 1];
          if (typeof key === 'string') onChange?.(key);
        }}
        showSearch={{
          filter: (input, path) =>
            path.some((o) => String(o.label).toLowerCase().includes(input.trim().toLowerCase())),
        }}
        displayRender={(labels) => labels.join(' / ')}
        placeholder={t('categoryPicker.placeholder')}
        loading={query.isPending}
        disabled={disabled}
        allowClear={false}
      />
      {found && (
        <Typography.Text
          type={found.subcategory.acceptance === 'review' ? 'warning' : 'secondary'}
          style={{ fontSize: 12 }}
        >
          {[suggestedNote, `MCC ${found.subcategory.mcc}`, hintOf(found.subcategory)]
            .filter(Boolean)
            .join(' · ')}
        </Typography.Text>
      )}
    </Flex>
  );
}
