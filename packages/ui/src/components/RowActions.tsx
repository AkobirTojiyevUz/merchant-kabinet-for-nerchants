import { MoreOutlined } from '@ant-design/icons';
import { App, Button, Dropdown } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

export interface RowAction<K extends string> {
  key: K;
  label: ReactNode;
  danger?: boolean;
  disabled?: boolean;
  /** Ask before running: the title and an optional consequence line. */
  confirm?: { title: ReactNode; description?: ReactNode; okText?: string };
}

interface Props<K extends string> {
  actions: RowAction<K>[];
  onSelect: (key: K) => void;
  loading?: boolean;
}

/**
 * Table row actions behind a single «⋯» button, so a list does not repeat
 * the same pair of buttons on every line.
 */
export function RowActions<K extends string>({ actions, onSelect, loading }: Props<K>) {
  const { t } = useTranslation('ui');
  const { modal } = App.useApp();
  if (!actions.length) return null;

  const select = (key: K) => {
    const action = actions.find((a) => a.key === key);
    if (!action?.confirm) return onSelect(key);
    void modal.confirm({
      title: action.confirm.title,
      content: action.confirm.description,
      okText: action.confirm.okText ?? t('actions.confirm'),
      cancelText: t('actions.cancel'),
      okButtonProps: { danger: action.danger },
      onOk: () => onSelect(key),
    });
  };

  return (
    <Dropdown
      trigger={['click']}
      placement="bottomRight"
      menu={{
        items: actions.map(({ key, label, danger, disabled }) => ({ key, label, danger, disabled })),
        onClick: ({ key }) => select(key as K),
      }}
    >
      <Button type="text" icon={<MoreOutlined />} loading={loading} aria-label={t('actions.more')} />
    </Dropdown>
  );
}
