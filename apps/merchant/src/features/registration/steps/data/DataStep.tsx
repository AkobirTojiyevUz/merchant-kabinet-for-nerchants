import { CheckCircleFilled, PhoneOutlined } from '@ant-design/icons';
import { formatDate, formatInn, formatPhone, initials, normalizePhone, Pill, useAction } from '@uzcard/ui';
import { Alert, Avatar, Button, Card, Flex, Form, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { registrationApi } from '../../api';
import { defaultLogin, LOGIN_PATTERN } from '../../lib/names';
import { readiness } from '../../lib/readiness';
import { useAvailability } from '../../lib/useAvailability';
import type { RegistrationForm, RegistrationSession } from '../../types';
import styles from '../../registration.module.css';
import { DeclineModal } from './DeclineModal';
import { MerchantFields } from './MerchantFields';
import { OffersPanel } from './OffersPanel';

function AgentBanner({ agent }: { agent: NonNullable<RegistrationSession['agent']> }) {
  const { t } = useTranslation('registration');
  return (
    <Card>
      <Flex gap={12} align="center" wrap>
        <Avatar
          size={44}
          style={{ background: 'var(--tone-info-bg)', color: 'var(--tone-info-fg)', fontWeight: 700 }}
        >
          {initials(agent.name)}
        </Avatar>
        <div style={{ flex: 1, minWidth: 220 }}>
          <Typography.Text strong>{t('agent.title', { name: agent.name })}</Typography.Text>
          <div className={styles.hint}>{t('agent.text', { date: formatDate(agent.linkValidTo) })}</div>
        </div>
        <Button icon={<PhoneOutlined />} href={`tel:+${agent.phone}`}>
          {t('agent.call')}
        </Button>
      </Flex>
    </Card>
  );
}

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

/** Terminals found by INN are not connected at registration: that happens in the cabinet, product by product. */
function TerminalsInfo({ session }: { session: RegistrationSession }) {
  const { t } = useTranslation(['registration', 'common']);
  const eligible = session.terminals?.filter((x) => x.eligible).length ?? 0;
  return (
    <Card title={t('products.title')}>
      <div className={styles.tile}>
        <Typography.Text strong>
          {t('products.terminalsFound', { count: eligible, inn: formatInn(session.inn) })}
        </Typography.Text>
        <div className={styles.hint}>{t('products.terminalsLater')}</div>
      </div>
    </Card>
  );
}

interface Props {
  session: RegistrationSession;
  onRegistered: (token: string) => void;
}

/** «Заполните данные» — one form for new, manager-prepared, Islamic-client and no-terminal registrations. */
export function DataStep({ session, onRegistered }: Props) {
  const { t } = useTranslation(['registration', 'common']);
  const [form] = Form.useForm<RegistrationForm>();
  const values = Form.useWatch([], form) ?? ({} as Partial<RegistrationForm>);
  const [phoneVerified, setPhoneVerified] = useState(session.prefill.phoneVerified);
  const [logo, setLogo] = useState<File>();
  const [declineOpen, setDeclineOpen] = useState(false);

  const name = useAvailability('name', values.name ?? '', (values.name?.trim().length ?? 0) >= 2);
  const login = useAvailability('login', values.login ?? '', LOGIN_PATTERN.test(values.login ?? ''));
  const state = readiness(values, {
    kind: session.kind,
    nameAvailable: name.available,
    loginAvailable: login.available,
    phoneVerified,
  });
  const complete = useAction((v: RegistrationForm) =>
    registrationApi.complete(session.id, {
      name: v.name?.trim() ?? session.prefill.name,
      brand: v.brand?.trim() ?? session.prefill.brand,
      category: v.category ?? session.prefill.category,
      phone: normalizePhone(v.phone ?? session.prefill.phone),
      email: v.email ?? '',
      login: v.login ?? defaultLogin(session.head),
      password: v.password ?? '',
      logoName: logo?.name ?? session.prefill.logoLabel,
      platformOfferAccepted: !!v.accepted,
    }),
  );

  const noTerminals = session.kind === 'noTerminals';
  const missingBadge = state.missing.length
    ? t('data.left', { list: state.missing.map((m) => t(`missing.${m}`)).join(', ') })
    : t('data.filled');

  return (
    <Form<RegistrationForm>
      form={form}
      layout="vertical"
      requiredMark={false}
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
        if (state.blocker) return;
        complete.mutate(form.getFieldsValue(true) as RegistrationForm, {
          onSuccess: ({ token }) => onRegistered(token),
        });
      }}
    >
      <div className={styles.grid}>
        <div className={styles.stack}>
          <div>
            <Typography.Title level={2} style={{ margin: 0 }}>
              {noTerminals ? t('noTerminals.title', { inn: formatInn(session.inn) }) : t('data.title')}
            </Typography.Title>
            <Typography.Paragraph type="secondary" style={{ margin: '6px 0 0' }}>
              {noTerminals ? t('noTerminals.text') : t('data.text')}
            </Typography.Paragraph>
          </div>

          {session.agent && <AgentBanner agent={session.agent} />}
          {session.kind === 'islamic' && (
            <Alert
              type="success"
              showIcon
              title={t('islamic.title')}
              description={t('islamic.text', { org: session.legalName })}
            />
          )}
          {noTerminals && (
            <div className={styles.row}>
              <span className="muted">{t('noTerminals.acquirers')}</span>
              <span className={styles.rowValue}>{`${session.acquirers.join(', ')}, …`}</span>
            </div>
          )}

          <Card>
            <Flex justify="space-between" align="start" gap={8}>
              <div>
                <span className={styles.hint}>{t('data.orgCaption')}</span>
                <Typography.Title level={4} style={{ margin: '2px 0' }}>
                  {session.legalName}
                </Typography.Title>
                <span className="muted">{`${t('common:inn', { inn: formatInn(session.inn) })} · ${session.head}`}</span>
              </div>
              <Pill tone="success">{t('data.verified')}</Pill>
            </Flex>
          </Card>

          {state.needsForm && (
            <Card
              title={t('data.formTitle')}
              extra={<Pill tone={state.missing.length ? 'warning' : 'success'}>{missingBadge}</Pill>}
            >
              <Typography.Paragraph type="secondary">
                {session.agent ? t('data.formSubtitleAgent') : t('data.formSubtitle')}
              </Typography.Paragraph>
              <MerchantFields
                session={session}
                name={name}
                login={login}
                phoneVerified={phoneVerified}
                onPhoneVerified={() => setPhoneVerified(true)}
                logo={logo}
                onLogo={setLogo}
              />
            </Card>
          )}

          {!noTerminals && <TerminalsInfo session={session} />}
          {session.agent && <AgentPrepared agent={session.agent} />}
        </div>

        <OffersPanel
          blocker={state.blocker}
          missing={state.missing}
          submitting={complete.isPending}
          signedBy={`${session.headShort} · ${t('common:inn', { inn: formatInn(session.inn) })}`}
          onDecline={session.agent ? () => setDeclineOpen(true) : undefined}
        />
      </div>
      {session.agent && (
        <DeclineModal sessionId={session.id} open={declineOpen} onClose={() => setDeclineOpen(false)} />
      )}
    </Form>
  );
}
