import { Button, Popconfirm, type ButtonProps } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

interface Props extends Omit<ButtonProps, 'onClick'> {
  confirm: ReactNode;
  description?: ReactNode;
  onConfirm: () => void;
}

/** A button that asks "are you sure?" in a popover before running the action. */
export function ConfirmButton({ confirm, description, onConfirm, danger, children, ...button }: Props) {
  const { t } = useTranslation('ui');

  return (
    <Popconfirm
      title={confirm}
      description={description}
      okText={t('actions.confirm')}
      cancelText={t('actions.cancel')}
      okButtonProps={{ danger }}
      onConfirm={onConfirm}
    >
      <Button danger={danger} {...button}>
        {children}
      </Button>
    </Popconfirm>
  );
}
