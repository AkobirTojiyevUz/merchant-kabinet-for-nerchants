import {
  CheckCircleFilled,
  CheckOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  FormOutlined,
  MinusCircleOutlined,
  ShopOutlined,
} from '@ant-design/icons';
import { formatDate, formatInn } from '@uzcard/ui';
import { Button, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { taxIdTypeOf } from '@/shared/taxId';
import { useSession } from '@/shared/session/useSession';
import { useCallbackModal } from '../components/CallbackModal';
import { ProgressRows, StepCard } from '../components/StepCard';
import { usePause } from '../lib/usePause';
import type { RegistrationSession } from '../types';
import styles from '../registration.module.css';

/** No MID or terminal was found by the tax number: an operator checks the application; no cabinet yet. */
export function ReviewStep({ session }: { session: RegistrationSession }) {
  const { t } = useTranslation(['registration', 'common']);
  const context = taxIdTypeOf(session.taxIdType, session.inn);
  const [openCallback, callbackModal] = useCallbackModal();

  return (
    <StepCard
      icon={<ClockCircleOutlined className={styles.wait} />}
      title={t('review.title')}
      text={t('review.text', { context })}
      actions={<Button onClick={openCallback}>{t('header.callMe')}</Button>}
    >
      <ProgressRows
        rows={[
          { key: 'eds', label: t('wait.eds'), state: t('progress.done'), tone: 'success' },
          { key: 'req', label: t('wait.requisites'), state: t('progress.received'), tone: 'success' },
          {
            key: 'review',
            label: t('review.operator', { context, inn: formatInn(session.inn) }),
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

/** The application was turned down by an operator or ran out of time: start again with the key. */
export function ClosedStep({ session }: { session: RegistrationSession }) {
  const { t } = useTranslation('registration');
  const navigate = useNavigate();
  const [openCallback, callbackModal] = useCallbackModal();
  const rejected = session.status === 'rejected';

  return (
    <StepCard
      icon={
        rejected ? <CloseCircleOutlined className={styles.bad} /> : <ClockCircleOutlined className="subtle" />
      }
      title={t(rejected ? 'closed.rejectedTitle' : 'closed.expiredTitle')}
      text={rejected ? (session.rejectReason ?? t('closed.rejectedText')) : t('closed.expiredText')}
      actions={
        <>
          <Button type="primary" onClick={() => void navigate('/register')}>
            {t('closed.again')}
          </Button>
          <Button onClick={openCallback}>{t('header.callMe')}</Button>
        </>
      }
    >
      {callbackModal}
    </StepCard>
  );
}

export function ResumeStep({ session }: { session: RegistrationSession }) {
  const { t } = useTranslation(['registration', 'common', 'ui']);
  const context = taxIdTypeOf(session.taxIdType, session.inn);
  const { resume } = usePause();
  const [openCallback, callbackModal] = useCallbackModal();

  return (
    <StepCard
      icon={<FormOutlined className={styles.brand} />}
      caption={t('resume.caption')}
      title={t('resume.title')}
      text={t('resume.text', { context, org: session.legalName, inn: formatInn(session.inn) })}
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
          {
            key: 'req',
            label: t('resume.requisites', { context }),
            state: t('progress.received'),
            tone: 'success',
          },
          { key: 'data', label: t('resume.data'), state: t('progress.left'), tone: 'warning' },
        ]}
      />
      {callbackModal}
    </StepCard>
  );
}

/** The STIR or PINFL of the key already has a cabinet (onboarding.MERCHANT_EXISTS at start). */
export function ExistsStep({ org, taxId }: { org: string; taxId: string }) {
  const { t } = useTranslation(['registration', 'common']);
  const context = taxIdTypeOf(null, taxId);
  const navigate = useNavigate();
  const [openCallback, callbackModal] = useCallbackModal();

  return (
    <StepCard
      icon={<ShopOutlined className={styles.brand} />}
      title={t('exists.title', { org })}
      text={t('exists.text', { context })}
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
        <span className="muted">{t('exists.innFromKey', { context })}</span>
        <span className={styles.rowValue}>{formatInn(taxId)}</span>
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
      icon={<MinusCircleOutlined className="subtle" />}
      title={t('decline.doneTitle')}
      text={t('decline.done')}
      actions={<Button onClick={() => void navigate('/')}>{t('decline.toLanding')}</Button>}
    />
  );
}

export function SuccessStep({ session, token }: { session: RegistrationSession; token: string | null }) {
  const { t } = useTranslation(['registration', 'common']);
  const navigate = useNavigate();
  const { signIn } = useSession();
  const noTerminals = session.kind === 'noTerminals';
  const terminals = session.terminals.filter((x) => x.eligible).length;
  const date = formatDate(session.registeredAt, 'dateTime');
  // an agent already added branches and attached terminals; the merchant only connects and invites
  const prepared = !!session.agent;
  const setup = [
    {
      key: 'branch',
      done: prepared,
      label: t(prepared ? 'success.prepared.branch' : 'success.checklist.branch'),
      hint: t('success.checklistHint.branch'),
    },
    {
      key: 'terminals',
      done: prepared,
      label: t(prepared ? 'success.prepared.terminals' : 'success.checklist.terminals'),
      hint: t('success.checklistHint.terminals', { count: terminals }),
    },
    {
      key: 'connect',
      done: false,
      label: t('success.checklist.connect'),
      hint: t('success.checklistHint.connect'),
    },
    {
      key: 'staff',
      done: false,
      label: t('success.checklist.staff'),
      hint: t('success.checklistHint.staff'),
    },
  ];

  const goToCabinet = () => {
    if (!token) return void navigate('/login');
    signIn(token);
    void navigate('/cabinet');
  };

  return (
    <StepCard
      icon={<CheckCircleFilled className={styles.ok} />}
      title={t('success.title')}
      text={
        noTerminals
          ? t('success.textNoTerminals', { context: taxIdTypeOf(session.taxIdType, session.inn) })
          : t('success.text', { date })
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
            {setup.map((step, i) => (
              <li key={step.key} style={{ display: 'contents' }}>
                <span className={styles.num}>
                  {step.done ? <CheckOutlined className={styles.ok} aria-label={t('success.done')} /> : i + 1}
                </span>
                <span>
                  {step.label}
                  <span className={styles.hint}>{` · ${step.done ? t('success.done') : step.hint}`}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </StepCard>
  );
}
