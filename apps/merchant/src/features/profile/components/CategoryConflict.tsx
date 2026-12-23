import { Alert, Flex, Modal } from 'antd';
import { useTranslation } from 'react-i18next';
import { useProductName } from '@/features/terminals/labels';
import { isInstallment, type ProductCode } from '@/shared/types/domain';
import type { CategoryConflict } from '../api';

/** What the new category stops: the products and, for short installments, the longest term of each. */
function useConflictText() {
  const { t } = useTranslation('profile');
  const productName = useProductName();
  const name = (code: string) =>
    isInstallment(code as ProductCode) ? productName(code as ProductCode) : code;

  return ({ installment, products }: CategoryConflict) => ({
    limited: t(`conflict.limited.${installment}`, { products: products.map((p) => name(p.code)).join(', ') }),
    terms:
      installment === 'short'
        ? products
            .filter((p) => p.maxTerm !== null)
            .map((p) => t('conflict.maxTerm', { product: name(p.code), term: p.maxTerm }))
        : [],
    kept: t(`conflict.kept.${installment}`),
  });
}

/** Under the form while the picked category conflicts: said before the profile is saved. */
export function CategoryConflictNotice({ conflict }: { conflict: CategoryConflict }) {
  const { limited, terms, kept } = useConflictText()(conflict);
  return (
    <Alert
      type="warning"
      showIcon
      title={limited}
      description={[...terms, kept].join(' ')}
      style={{ marginBottom: 16 }}
    />
  );
}

/** The profile is saved only after the owner agrees with what the new category stops. */
export function CategoryConflictModal({
  conflict,
  loading,
  onClose,
  onConfirm,
}: {
  conflict: CategoryConflict | null;
  loading: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const { t } = useTranslation(['profile', 'ui']);
  const textOf = useConflictText();
  const text = conflict && textOf(conflict);

  return (
    <Modal
      open={!!conflict}
      title={t('conflict.title')}
      okText={t('ui:actions.confirm')}
      cancelText={t('ui:actions.cancel')}
      okButtonProps={{ loading }}
      onOk={onConfirm}
      onCancel={onClose}
      destroyOnHidden
    >
      {text && (
        <Flex vertical gap={12}>
          <span>{text.limited}</span>
          {text.terms.length > 0 && (
            <ul style={{ margin: 0, paddingInlineStart: 20 }}>
              {text.terms.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          )}
          <span>{text.kept}</span>
        </Flex>
      )}
    </Modal>
  );
}
