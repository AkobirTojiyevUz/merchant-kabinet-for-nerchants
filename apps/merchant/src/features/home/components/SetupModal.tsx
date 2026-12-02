import { CheckOutlined, EnvironmentOutlined } from '@ant-design/icons';
import { feedback } from '@uzcard/ui';
import { Button, Flex, Modal, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useSession } from '@/shared/session/useSession';
import styles from '../Home.module.css';

const laterKey = (merchantId: string) => `uzcard-merchant.setup-later.${merchantId}`;

function readLater(merchantId: string) {
  try {
    return window.sessionStorage.getItem(laterKey(merchantId)) === '1';
  } catch {
    return false;
  }
}

/** First-run guide: without a branch with a terminal nothing can be connected (owner only). */
export function SetupModal() {
  const { t } = useTranslation('home');
  const navigate = useNavigate();
  const { merchant, access, merchantId } = useSession();
  const [later, setLater] = useState(() => (merchantId ? readLater(merchantId) : false));
  const setup = merchant?.needsSetup;

  if (!setup || !access.isOwner || later || !merchantId) return null;

  const postpone = () => {
    try {
      window.sessionStorage.setItem(laterKey(merchantId), '1');
    } catch {
      /* the modal comes back on the next visit to «Главная» */
    }
    setLater(true);
    feedback.info(t('setup.laterToast'));
  };

  const steps = [
    {
      key: 'branch',
      done: setup.branches > 0,
      sub: setup.branches > 0 ? t('setup.done') : t('setup.branchSub'),
    },
    {
      key: 'terminal',
      done: setup.branches > 0 && setup.unboundTerminals === 0,
      sub: t('setup.terminalSub', { count: setup.unboundTerminals }),
    },
  ] as const;

  return (
    <Modal
      open
      width={500}
      onCancel={postpone}
      footer={
        <Flex justify="end" gap={8}>
          <Button onClick={postpone}>{t('setup.later')}</Button>
          <Button type="primary" onClick={() => void navigate('/cabinet/branches/new?preselect=unbound')}>
            {t('setup.go')}
          </Button>
        </Flex>
      }
    >
      <Flex vertical gap={16} align="start">
        <EnvironmentOutlined style={{ fontSize: 28, color: 'var(--brand-primary)' }} />
        <Typography.Title level={4} style={{ margin: 0 }}>
          {t('setup.title')}
        </Typography.Title>
        <Typography.Text type="secondary">{t('setup.body')}</Typography.Text>
        {steps.map((s, i) => (
          <Flex key={s.key} align="center" gap={12}>
            <span className={`${styles.step} ${s.done ? styles.stepDone : ''}`}>
              {s.done ? <CheckOutlined /> : i + 1}
            </span>
            <Flex vertical>
              <Typography.Text strong>{t(`setup.steps.${s.key}`)}</Typography.Text>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {s.sub}
              </Typography.Text>
            </Flex>
          </Flex>
        ))}
      </Flex>
    </Modal>
  );
}
