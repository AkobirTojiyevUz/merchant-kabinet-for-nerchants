import { CheckCircleFilled } from '@ant-design/icons';
import { formatInn, formatPhone } from '@uzcard/ui';
import { Card, Flex, Form, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { taxIdTypeOf } from '@/shared/taxId';
import { AgentBanner } from '../../components/AgentBanner';
import { FormSection } from '../../components/FormSection';
import { StepIntro } from '../../components/StepIntro';
import { defaultLogin, LOGIN_PATTERN } from '../../lib/names';
import {
  COMPANY_FIELDS,
  CONTACT_FIELDS,
  CREDENTIAL_FIELDS,
  missingFields,
  type RequiredField,
} from '../../lib/readiness';
import { useAvailability } from '../../lib/useAvailability';
import { useFieldErrors } from '../../lib/useFieldErrors';
import { useRegister, type Registered } from '../../lib/useRegister';
import type { RegistrationForm, RegistrationSession } from '../../types';
import styles from '../../registration.module.css';
import { CredentialsFields } from './CredentialsFields';
import { DeclineModal } from './DeclineModal';
import { LegalEntityCard } from './LegalEntityCard';
import { CompanyFields, ContactFields } from './MerchantFields';
import { OffersPanel } from './OffersPanel';

function AgentPrepared({ agent }: { agent: NonNullable<RegistrationSession['agent']> }) {
  const { t } = useTranslation('registration');
  return (
    <Card>
      <Flex gap={12} align="start">
        <CheckCircleFilled className={styles.ok} style={{ fontSize: 18, marginTop: 2 }} />
        <div>
          <Typography.Text strong>{t('agent.branches', { count: agent.branches })}</Typography.Text>
          <div className={styles.hint}>{t('agent.branchesHint')}</div>
        </div>
      </Flex>
    </Card>
  );
}

/** Terminals found by the tax number are not connected at registration: that happens in the cabinet, product by product. */
function TerminalsInfo({ session }: { session: RegistrationSession }) {
  const { t } = useTranslation(['registration', 'common']);
  const eligible = session.terminals.filter((x) => x.eligible).length;
  return (
    <Card title={t('products.title')}>
      <div className={styles.tile}>
        <Typography.Text strong>
          {t('products.terminalsFound', {
            context: taxIdTypeOf(session.taxIdType, session.inn),
            count: eligible,
            inn: formatInn(session.inn),
          })}
        </Typography.Text>
        <div className={styles.hint}>{t('products.terminalsLater')}</div>
      </div>
    </Card>
  );
}

const FIELDS = [...COMPANY_FIELDS, ...CONTACT_FIELDS, ...CREDENTIAL_FIELDS] as const;

interface Props {
  session: RegistrationSession;
  onRegistered: (registered: Registered) => void;
}

/** «Заполните данные» — one form for new, manager-prepared and no-terminal registrations. */
export function DataStep({ session, onRegistered }: Props) {
  const { t } = useTranslation(['registration', 'common']);
  const context = taxIdTypeOf(session.taxIdType, session.inn);
  const [form] = Form.useForm<RegistrationForm>();
  const values = Form.useWatch([], form) ?? ({} as Partial<RegistrationForm>);
  const [phoneVerified, setPhoneVerified] = useState(session.prefill.phoneVerified);
  const [logo, setLogo] = useState<File>();
  const [declineOpen, setDeclineOpen] = useState(false);

  const name = useAvailability('name', values.name ?? '', (values.name?.trim().length ?? 0) >= 2);
  const login = useAvailability('login', values.login ?? '', LOGIN_PATTERN.test(values.login ?? ''));
  const missing = missingFields<RequiredField>([...FIELDS, 'accepted'], values, {
    name,
    login,
    phoneVerified,
  });
  const { attempt, ...errors } = useFieldErrors(values, missing, context);
  const complete = useRegister(session, logo);
  const left = (fields: readonly RequiredField[]) => fields.filter((f) => missing.includes(f)).length;

  const noTerminals = session.kind === 'noTerminals';
  return (
    <Form<RegistrationForm>
      form={form}
      layout="vertical"
      className={styles.form}
      noValidate
      initialValues={{
        name: session.prefill.name,
        brand: session.prefill.brand,
        category: session.prefill.category || undefined,
        phone: session.prefill.phone ? formatPhone(session.prefill.phone) : '+998 ',
        email: session.prefill.email,
        login: session.prefill.login || defaultLogin(session.head),
        accepted: false,
      }}
      onFinish={() => {
        if (!attempt()) return;
        complete.mutate(form.getFieldsValue(true) as RegistrationForm, {
          onSuccess: onRegistered,
        });
      }}
    >
      <StepIntro
        title={
          noTerminals ? t('noTerminals.title', { context, inn: formatInn(session.inn) }) : t('data.title')
        }
        text={noTerminals ? t('noTerminals.text', { context }) : t('data.text')}
      />
      <div className={styles.grid} style={{ marginTop: 24 }}>
        <div className={styles.stack}>
          {session.agent && <AgentBanner agent={session.agent} />}
          {noTerminals && (
            <div className={styles.row}>
              <span className="muted">{t('noTerminals.acquirers')}</span>
              <span className={styles.rowValue}>{`${session.acquirers.join(', ')}, …`}</span>
            </div>
          )}

          <LegalEntityCard session={session} badge={t('data.verified')} />

          <FormSection
            number={1}
            title={t('data.section.company', { context })}
            text={session.agent ? t('data.formSubtitleAgent') : t('data.formSubtitle')}
            left={left(COMPANY_FIELDS)}
          >
            <CompanyFields session={session} name={name} errors={errors} logo={logo} onLogo={setLogo} />
          </FormSection>
          <FormSection
            number={2}
            title={t('data.section.contacts')}
            text={t('data.section.contactsText')}
            left={left(CONTACT_FIELDS)}
          >
            <ContactFields
              session={session}
              phoneVerified={phoneVerified}
              onPhoneVerified={() => setPhoneVerified(true)}
              errors={errors}
            />
          </FormSection>
          <FormSection
            number={3}
            title={t('data.section.credentials')}
            text={t('data.credentialsIntro', { context })}
            left={left(CREDENTIAL_FIELDS)}
          >
            <CredentialsFields login={login} errors={errors} />
          </FormSection>

          {!noTerminals && <TerminalsInfo session={session} />}
          {session.agent && <AgentPrepared agent={session.agent} />}
        </div>

        <OffersPanel
          fields={FIELDS}
          missing={missing}
          errors={errors}
          context={context}
          submitting={complete.isPending}
          signedBy={`${session.headShort} · ${t('common:inn', { context, inn: formatInn(session.inn) })}`}
          onDecline={session.agent ? () => setDeclineOpen(true) : undefined}
        />
      </div>
      {session.agent && (
        <DeclineModal sessionId={session.id} open={declineOpen} onClose={() => setDeclineOpen(false)} />
      )}
    </Form>
  );
}
