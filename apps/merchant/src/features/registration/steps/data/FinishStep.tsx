import { Alert, Card, Form, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { taxIdTypeOf } from '@/shared/taxId';
import { StepIntro } from '../../components/StepIntro';
import { defaultLogin, LOGIN_PATTERN } from '../../lib/names';
import { readiness } from '../../lib/readiness';
import { useAvailability } from '../../lib/useAvailability';
import { useRegister, type Registered } from '../../lib/useRegister';
import type { RegistrationForm, RegistrationSession } from '../../types';
import styles from '../../registration.module.css';
import { CredentialsFields } from './CredentialsFields';
import { LegalEntityCard } from './LegalEntityCard';
import { OffersPanel } from './OffersPanel';

interface Props {
  session: RegistrationSession;
  onRegistered: (registered: Registered) => void;
}

/**
 * A signed application (only the cabinet login was left) or one an operator approved (the SMS led
 * here): no form and no signature again — the login, the password and the platform offer finish it.
 */
export function FinishStep({ session, onRegistered }: Props) {
  const { t } = useTranslation(['registration', 'common']);
  const context = taxIdTypeOf(session.taxIdType, session.inn);
  const [form] = Form.useForm<RegistrationForm>();
  const values = Form.useWatch([], form) ?? ({} as Partial<RegistrationForm>);
  const login = useAvailability('login', values.login ?? '', LOGIN_PATTERN.test(values.login ?? ''));
  const state = readiness(values, {
    nameAvailable: undefined,
    loginAvailable: login.available,
    phoneVerified: true,
    finishOnly: true,
  });
  const complete = useRegister(session, undefined);
  const approved = session.status === 'approved';

  return (
    <Form<RegistrationForm>
      form={form}
      layout="vertical"
      requiredMark={false}
      initialValues={{ login: session.prefill.login || defaultLogin(session.head), accepted: false }}
      onFinish={() => {
        if (state.blocker) return;
        complete.mutate(form.getFieldsValue(true) as RegistrationForm, { onSuccess: onRegistered });
      }}
    >
      <StepIntro
        title={t(approved ? 'finish.approvedTitle' : 'finish.signedTitle')}
        text={t('finish.text')}
      />
      <div className={styles.grid} style={{ marginTop: 24 }}>
        <div className={styles.stack}>
          {approved && <Alert type="success" showIcon title={t('finish.approvedNote')} />}

          <LegalEntityCard
            session={session}
            badge={t(approved ? 'finish.approvedBadge' : 'finish.signedBadge')}
          />

          <Card title={t('finish.credentialsTitle')}>
            <Typography.Paragraph type="secondary">
              {t('data.credentialsIntro', { context })}
            </Typography.Paragraph>
            <CredentialsFields login={login} />
          </Card>
        </div>

        <OffersPanel
          blocker={state.blocker}
          missing={state.missing}
          context={context}
          submitting={complete.isPending}
        />
      </div>
    </Form>
  );
}
