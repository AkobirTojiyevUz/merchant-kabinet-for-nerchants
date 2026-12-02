import { CheckCircleFilled, ShopOutlined } from '@ant-design/icons';
import { formatDate, formatInn } from '@uzcard/ui';
import { Button, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useSession } from '@/shared/session/useSession';
import { useCallbackModal } from '../components/CallbackModal';
import { ProgressRows, StepCard } from '../components/StepCard';
import { usePause } from '../lib/usePause';
import type { RegistrationSession } from '../types';
import styles from '../registration.module.css';

export function WaitStep({ session }: { session: RegistrationSession }) {
  const { t } = useTranslation(['registration', 'common']);
  const { pause } = usePause();
  const [openCallback, callbackModal] = useCallbackModal();

  return (
    <StepCard
      title={t('wait.title')}
      text={t('wait.text')}
      actions={
        <>
          <Button onClick={openCallback}>{t('header.callMe')}</Button>
          <Button type="link" onClick={pause}>
            {t('wait.later')}
          </Button>
        </>
      }
    >
      <ProgressRows
        rows={[
          { key: 'eds', label: t('wait.eds'), state: t('progress.done'), tone: 'success' },
          { key: 'req', label: t('wait.requisites'), state: t('progress.received'), tone: 'success' },
          {
            key: 'terminals',
            label: t('wait.terminals', { inn: formatInn(session.inn) }),
            state: t('progress.requesting'),
            tone: 'warning',
            busy: true,
          },
        ]}
      />
      {callbackModal}
    </StepCard>
  );
}

export function ResumeStep({ session }: { session: RegistrationSession }) {
  const { t } = useTranslation(['registration', 'common', 'ui']);
  const { resume } = usePause();
  const [openCallback, callbackModal] = useCallbackModal();

  return (
    <StepCard
      caption={t('resume.caption')}
      title={t('resume.title')}
      text={t('resume.text', { org: session.legalName, inn: formatInn(session.inn) })}
      actions={
        <>
          <Button type="primary" onClick={resume}>
            {t('ui:actions.continue')}
          </Button>
          <Button onClick={openCallback}>{t('header.callMe')}</Button>
        </>
      }
    >
      <ProgressRows
        rows={[
          { key: 'eds', label: t('resume.eds'), state: t('progress.done'), tone: 'success' },
          { key: 'req', label: t('resume.requisites'), state: t('progress.received'), tone: 'success' },
          { key: 'data', label: t('resume.data'), state: t('progress.left'), tone: 'warning' },
        ]}
      />
      {callbackModal}
    </StepCard>
  );
}

export function ExistsStep({ session }: { session: RegistrationSession }) {
  const { t } = useTranslation(['registration', 'common']);
  const navigate = useNavigate();
  const [openCallback, callbackModal] = useCallbackModal();

  return (
    <StepCard
      title={t('exists.title', { org: session.legalName })}
      text={t('exists.text')}
      actions={
        <>
          <Button type="primary" onClick={() => void navigate('/login')}>
            {t('exists.login')}
          </Button>
          <Button onClick={openCallback}>{t('exists.notMe')}</Button>
          <Button type="link" onClick={() => void navigate('/register')}>
            {t('anotherKey')}
          </Button>
        </>
      }
    >
      <div className={styles.row}>
        <span className="muted">{t('exists.innFromKey')}</span>
        <span className={styles.rowValue}>{formatInn(session.inn)}</span>
      </div>
      {callbackModal}
    </StepCard>
  );
}

export function DeclinedStep() {
  const { t } = useTranslation('registration');
  const navigate = useNavigate();
  return (
    <StepCard
      title={t('decline.doneTitle')}
      text={t('decline.done')}
      actions={<Button onClick={() => void navigate('/')}>{t('decline.toLanding')}</Button>}
    />
  );
}

const SETUP = ['branch', 'terminals', 'connect', 'staff'] as const;

export function SuccessStep({ session, token }: { session: RegistrationSession; token: string | null }) {
  const { t } = useTranslation(['registration', 'common']);
  const navigate = useNavigate();
  const { signIn } = useSession();
  const noTerminals = session.kind === 'noTerminals';
  const terminals = session.terminals?.filter((x) => x.eligible).length ?? 0;
  const date = formatDate(session.registeredAt, 'dateTime');

  const goToCabinet = () => {
    if (!token) return void navigate('/login');
    signIn(token);
    void navigate('/cabinet');
  };

  return (
    <StepCard
      icon={<CheckCircleFilled className={styles.ok} style={{ fontSize: 40 }} />}
      title={t('success.title')}
      text={
        noTerminals
          ? t('success.textNoTerminals')
          : `${t('success.text', { date })}${session.agent ? ` ${t('success.cashiersInvited')}` : ''}`
      }
      actions={
        <Button type="primary" size="large" icon={<ShopOutlined />} onClick={goToCabinet}>
          {token ? t('success.toCabinet') : t('exists.login')}
        </Button>
      }
    >
      {!noTerminals && (
        <div>
          <Typography.Text strong>{t('success.checklistTitle')}</Typography.Text>
          <ol className={styles.numbered} style={{ marginTop: 8 }}>
            {SETUP.map((key, i) => (
              <li key={key} style={{ display: 'contents' }}>
                <span className={styles.num}>{i + 1}</span>
                <span>
                  {t(`success.checklist.${key}`)}
                  <span
                    className={styles.hint}
                  >{` · ${t(`success.checklistHint.${key}`, { count: terminals })}`}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </StepCard>
  );
}
