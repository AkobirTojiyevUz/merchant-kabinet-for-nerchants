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

/**
 * First-run guide (owner only): without a branch with a terminal nothing can be connected;
 * after an agent prepared branches the only step left is connecting terminals with an ЭЦП signature.
 */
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

  const connect = setup.stage === 'connect';
  const branchReady = setup.branches > 0;
  const steps: { key: 'branch' | 'terminal' | 'connect'; done: boolean; sub: string }[] = [
    { key: 'branch', done: branchReady, sub: branchReady ? t('setup.done') : t('setup.branchSub') },
    {
      key: 'terminal',
      done: connect || (branchReady && setup.unboundTerminals === 0),
      sub: connect ? t('setup.done') : t('setup.terminalSub', { count: setup.unboundTerminals }),
    },
    ...(setup.preparedBy ? [{ key: 'connect' as const, done: false, sub: t('setup.connectSub') }] : []),
  ];

  const go = () => {
    if (!connect) return void navigate('/cabinet/branches/new?preselect=unbound');
    setLater(true);
    feedback.info(t('setup.connectToast'));
    void navigate('/cabinet/terminals');
  };

  return (
    <Modal
      open
      width={500}
      onCancel={postpone}
      footer={
        <Flex justify="end" gap={8}>
          <Button onClick={postpone}>{t('setup.later')}</Button>
          <Button type="primary" onClick={go}>
            {t('setup.go')}
          </Button>
        </Flex>
      }
    >
      <Flex vertical gap={16} align="start">
        <EnvironmentOutlined style={{ fontSize: 28, color: 'var(--brand-primary)' }} />
        <Typography.Title level={4} style={{ margin: 0 }}>
          {t(connect ? 'setup.connectTitle' : 'setup.title')}
        </Typography.Title>
        <Typography.Text type="secondary">
          {connect ? t('setup.connectBody', { agent: setup.preparedBy }) : t('setup.body')}
        </Typography.Text>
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
