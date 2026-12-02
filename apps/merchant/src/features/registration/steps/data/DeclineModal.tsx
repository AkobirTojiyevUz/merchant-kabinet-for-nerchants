import { ReasonModal, useAction } from '@uzcard/ui';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { registrationApi } from '../../api';
import { DECLINE_REASONS, type DeclineReason } from '../../types';

interface Props {
  sessionId: string;
  open: boolean;
  onClose: () => void;
}

/** «Почему не хотите подключаться?» — only for manager-prepared links; the reason goes to the manager. */
export function DeclineModal({ sessionId, open, onClose }: Props) {
  const { t } = useTranslation('registration');
  const navigate = useNavigate();
  const decline = useAction((reason: DeclineReason) => registrationApi.decline(sessionId, reason), {
    success: t('decline.done'),
  });

  return (
    <ReasonModal
      open={open}
      title={t('decline.title')}
      okText={t('decline.submit')}
      options={DECLINE_REASONS.map((value) => ({ value, label: t(`decline.reasons.${value}`) }))}
      loading={decline.isPending}
      onClose={onClose}
      onSubmit={(reason) =>
        decline.mutate(reason as DeclineReason, {
          onSuccess: () => {
            onClose();
            void navigate('/');
          },
        })
      }
    />
  );
}
