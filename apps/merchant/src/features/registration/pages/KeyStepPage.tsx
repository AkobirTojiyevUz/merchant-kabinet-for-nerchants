import { CheckCircleFilled, CopyOutlined, WarningFilled } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { ApiError, Caption, describeError, feedback, formatDate, formatInn, Pill } from '@uzcard/ui';
import { Alert, Button, Card, Flex, Radio, Skeleton, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { edsApi } from '@/shared/eds/api';
import { eds, taxIdOfKey, type Certificate } from '@/shared/eds/client';
import { edsErrorKey, isSignCancelled, useSignature } from '@/shared/eds/useSignature';
import { taxIdTypeOf } from '@/shared/taxId';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { registrationApi, registrationQueries } from '../api';
import { AgentBanner } from '../components/AgentBanner';
import { RegistrationSteps } from '../components/RegistrationSteps';
import { TariffFacts } from '../components/TariffFacts';
import { isValidAgentContext, useAgentContext } from '../lib/agentContext';
import { ExistsStep } from '../steps/StatusSteps';
import type { AgentContext, KeyTag } from '../types';
import styles from '../registration.module.css';

const NEEDS = ['key', 'contacts', 'requisites'] as const;
const TROUBLES = ['noEimzo', 'blocked', 'noKey', 'expired'] as const;

function CertificateOption({ cert, tag }: { cert: Certificate; tag: KeyTag | undefined }) {
  const { t } = useTranslation(['registration', 'common']);
  const subtitle = [
    cert.orgName,
    cert.inn
      ? t('common:inn', { inn: formatInn(cert.inn) })
      : cert.pinflMasked && t('common:inn', { context: 'PINFL', inn: cert.pinflMasked }),
    t('common:eds.validTo', { date: formatDate(cert.validTo) }),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Flex justify="space-between" align="center" gap={12} wrap style={{ width: '100%' }}>
      <Flex vertical>
        <Typography.Text strong>{`${cert.holder} — ${t(`common:eds.kind.${cert.kind}`)}`}</Typography.Text>
        <Caption>{subtitle}</Caption>
      </Flex>
      {tag && !cert.expired ? (
        <Pill tone="info">{t(`key.tag.${tag}`)}</Pill>
      ) : (
        <StatusBadge group="certificate" value={cert.expired ? 'expired' : 'valid'} />
      )}
    </Flex>
  );
}

type Organisation = { org: string; taxId: string };

interface ChooserProps {
  agent: AgentContext | null;
  onStarted: () => void;
  onExists: (organisation: Organisation) => void;
}

function KeyChooser({ agent, onStarted, onExists }: ChooserProps) {
  const { t } = useTranslation(['registration', 'common']);
  const navigate = useNavigate();
  const { sign } = useSignature();
  const available = useQuery({ queryKey: ['eds', 'available'], queryFn: eds.isAvailable, retry: false });
  const certs = useQuery({
    queryKey: ['eds', 'certificates'],
    queryFn: eds.certificates,
    enabled: available.data === true,
    retry: false,
  });
  const tags = useQuery(registrationQueries.keyTags(agent && 'token' in agent ? agent.token : undefined));
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const list = certs.data ?? [];
  const tagOf = (cert: Certificate) => tags.data?.[taxIdOfKey(cert) ?? ''];
  const usable = list.filter((c) => !c.expired);
  // the key a manager prepared the application for comes first
  const chosen = selected ? list.find((c) => c.id === selected) : (usable.find(tagOf) ?? usable[0]);
  const hasExpired = list.some((c) => c.expired);

  const proceed = async () => {
    if (!chosen) return;
    const taxId = taxIdOfKey(chosen) ?? '';
    setBusy(true);
    try {
      const { signature } = await sign({
        items: [t('signItems.login'), t('signItems.consent', { context: taxIdTypeOf(null, taxId) })],
        taxId,
        // a new challenge on every attempt: a refused agent link has used the previous one up
        document: edsApi.challenge,
      });
      const session = await registrationApi.start(signature, agent);
      onStarted();
      void navigate(`/register/${session.id}`);
    } catch (error) {
      if (error instanceof ApiError && error.is('MERCHANT_EXISTS'))
        onExists({ org: chosen.orgName ?? chosen.holder, taxId });
      else if (!isSignCancelled(error)) feedback.error(describeError(error));
    } finally {
      setBusy(false);
    }
  };

  if (available.isPending || (available.data && certs.isPending))
    return <Skeleton active paragraph={{ rows: 4 }} />;

  const unusable = available.error ?? certs.error;
  if (unusable) return <Alert type="warning" showIcon title={t(`common:${edsErrorKey(unusable)}`)} />;
  if (!available.data) {
    return <Alert type="warning" showIcon title={t('key.noEimzoTitle')} description={t('key.noEimzoText')} />;
  }

  return (
    <Flex vertical gap={16}>
      <Flex justify="space-between" align="center" className={styles.tile}>
        <Flex gap={8} align="center">
          <CheckCircleFilled className={styles.ok} />
          {t('key.eimzoReady')}
        </Flex>
        <Pill tone="success">{t('key.ready')}</Pill>
      </Flex>

      <Typography.Text strong>{t('key.choose')}</Typography.Text>
      <Radio.Group
        value={chosen?.id}
        onChange={(e) => setSelected(e.target.value as string)}
        style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
        aria-label={t('key.choose')}
      >
        {list.map((cert) => (
          <label
            key={cert.id}
            className={`${styles.option} ${chosen?.id === cert.id ? styles.optionOn : ''}`}
            style={{ opacity: cert.expired ? 0.55 : 1 }}
          >
            <Radio value={cert.id} disabled={cert.expired} />
            <CertificateOption cert={cert} tag={tagOf(cert)} />
          </label>
        ))}
      </Radio.Group>

      {!list.length && (
        <Alert
          type="warning"
          showIcon
          title={t('key.trouble.noKey.title')}
          description={t('key.needKey')}
          action={
            <Button size="small" loading={certs.isFetching} onClick={() => void certs.refetch()}>
              {t('common:eds.retry')}
            </Button>
          }
        />
      )}

      {hasExpired && (
        <Alert
          type="warning"
          showIcon
          icon={<WarningFilled />}
          title={t('key.expiredWarning')}
          action={
            <Button size="small" onClick={() => feedback.info(t('key.renewHint'))}>
              {t('key.renew')}
            </Button>
          }
        />
      )}

      <Button type="primary" size="large" disabled={!chosen} loading={busy} onClick={() => void proceed()}>
        {t('key.signAndContinue')}
      </Button>

      <Alert
        type="info"
        title={t('key.notListedTitle')}
        description={t('key.notListedText')}
        action={
          <Button
            size="small"
            icon={<CopyOutlined />}
            onClick={() =>
              void navigator.clipboard
                .writeText(window.location.href)
                .then(() => feedback.success(t('key.linkCopied')))
            }
          >
            {t('key.copyLink')}
          </Button>
        }
      />
    </Flex>
  );
}

/**
 * A manager's link: the token is checked once to show who sent it (the short code is checked when the
 * session starts). A link that is gone or expired is said plainly, with a way to register without it.
 */
function AgentLinkState({ agent, onDrop }: { agent: AgentContext; onDrop: () => void }) {
  const { t } = useTranslation('registration');
  const valid = isValidAgentContext(agent);
  const link = useQuery({
    ...registrationQueries.agentLink('token' in agent ? agent.token : ''),
    enabled: valid && 'token' in agent,
  });

  const refused =
    !valid ||
    (link.error instanceof ApiError &&
      link.error.is('ONBOARDING_AGENT_LINK_NOT_FOUND', 'ONBOARDING_AGENT_LINK_EXPIRED'));
  if (refused) {
    return (
      <Alert
        type="error"
        showIcon
        title={valid ? describeError(link.error) : t('errors.agentLinkInvalid')}
        description={t('agent.linkRefused')}
        action={
          <Button size="small" onClick={onDrop}>
            {t('agent.withoutLink')}
          </Button>
        }
      />
    );
  }
  if (link.data) return <AgentBanner agent={link.data.agent} />;
  if (link.error) return <Alert type="warning" showIcon title={describeError(link.error)} />;
  if (link.isFetching) return <Skeleton active avatar paragraph={{ rows: 1 }} />;
  return <Alert type="info" showIcon title={t('agent.codeNote')} />;
}

export function KeyStepPage() {
  const { t } = useTranslation('registration');
  const navigate = useNavigate();
  const { agent, clear } = useAgentContext();
  const [exists, setExists] = useState<Organisation | null>(null);

  if (exists) {
    return (
      <div className={styles.stack}>
        <RegistrationSteps current={0} />
        <ExistsStep {...exists} />
      </div>
    );
  }

  return (
    <div className={styles.stack}>
      <RegistrationSteps current={0} />
      <div className={styles.grid}>
        <Card>
          <Flex vertical gap={16}>
            <div>
              <Pill tone="info">{t('key.badge')}</Pill>
              <Typography.Title level={2} style={{ margin: '12px 0 0' }}>
                {t('key.title')}
              </Typography.Title>
            </div>
            {agent && (
              <AgentLinkState
                agent={agent}
                onDrop={() => {
                  clear();
                  void navigate('/register', { replace: true });
                }}
              />
            )}
            <TariffFacts layout="tiles" />
            <KeyChooser agent={agent} onStarted={clear} onExists={setExists} />
          </Flex>
        </Card>

        <Card className={styles.sticky}>
          <Typography.Title level={5} style={{ marginTop: 0 }}>
            {t('key.needsTitle')}
          </Typography.Title>
          <ol className={styles.numbered}>
            {NEEDS.map((key, i) => (
              <li key={key} style={{ display: 'contents' }}>
                <span className={styles.num}>{String(i + 1).padStart(2, '0')}</span>
                <span>{t(`key.needs.${key}`)}</span>
              </li>
            ))}
          </ol>
          <Typography.Title level={5}>{t('key.troubleTitle')}</Typography.Title>
          <Flex vertical gap={12}>
            {TROUBLES.map((key) => (
              <div key={key}>
                <Typography.Text strong>{t(`key.trouble.${key}.title`)}</Typography.Text>
                <div className={styles.hint}>{t(`key.trouble.${key}.text`)}</div>
              </div>
            ))}
          </Flex>
        </Card>
      </div>
    </div>
  );
}
