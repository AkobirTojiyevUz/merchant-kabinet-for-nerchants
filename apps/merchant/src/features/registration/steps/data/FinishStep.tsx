import { formatInn, Pill } from '@uzcard/ui';
import { Alert, Card, Flex, Form, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { defaultLogin, LOGIN_PATTERN } from '../../lib/names';
import { readiness } from '../../lib/readiness';
import { useAvailability } from '../../lib/useAvailability';
import { useRegister, type Registered } from '../../lib/useRegister';
import type { RegistrationForm, RegistrationSession } from '../../types';
import styles from '../../registration.module.css';
import { CredentialsFields } from './CredentialsFields';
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
  const [form] = Form.useForm<RegistrationForm>();
  const values = Form.useWatch([], form) ?? ({} as Partial<RegistrationForm>);
  const login = useAvailability('login', values.login ?? '', LOGIN_PATTERN.test(values.login ?? ''));
  const state = readiness(values, {
    kind: session.kind,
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
      <div className={styles.grid}>
        <div className={styles.stack}>
          <div>
            <Typography.Title level={2} style={{ margin: 0 }}>
              {t(approved ? 'finish.approvedTitle' : 'finish.signedTitle')}
            </Typography.Title>
            <Typography.Paragraph type="secondary" style={{ margin: '6px 0 0' }}>
              {t('finish.text')}
            </Typography.Paragraph>
          </div>

          {approved && <Alert type="success" showIcon title={t('finish.approvedNote')} />}

          <Card>
            <Flex justify="space-between" align="start" gap={8}>
              <div>
                <span className={styles.hint}>{t('data.orgCaption')}</span>
                <Typography.Title level={4} style={{ margin: '2px 0' }}>
                  {session.legalName}
                </Typography.Title>
                <span className="muted">{`${t('common:inn', { inn: formatInn(session.inn) })} · ${session.head}`}</span>
              </div>
              <Pill tone="success">{t(approved ? 'finish.approvedBadge' : 'finish.signedBadge')}</Pill>
            </Flex>
          </Card>

          <Card title={t('finish.credentialsTitle')}>
            <Typography.Paragraph type="secondary">{t('data.credentialsIntro')}</Typography.Paragraph>
            <CredentialsFields login={login} />
          </Card>
        </div>

        <OffersPanel blocker={state.blocker} missing={state.missing} submitting={complete.isPending} />
      </div>
    </Form>
  );
}
