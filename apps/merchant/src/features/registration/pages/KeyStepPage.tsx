import { CopyOutlined, WarningFilled } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { ApiError, describeError, feedback, Pill } from '@uzcard/ui';
import { Alert, Button, Card, Flex, Skeleton, Spin, Typography } from 'antd';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { edsApi } from '@/shared/eds/api';
import { CertificatePicker } from '@/shared/eds/CertificatePicker';
import { eds, taxIdOfKey, type Certificate } from '@/shared/eds/client';
import { edsErrorKey, isSignCancelled, useSignature } from '@/shared/eds/useSignature';
import { taxIdTypeOf } from '@/shared/taxId';
import { registrationApi, registrationQueries } from '../api';
import { AgentBanner } from '../components/AgentBanner';
import { RegistrationSteps } from '../components/RegistrationSteps';
import { StepIntro } from '../components/StepIntro';
import { TariffFacts } from '../components/TariffFacts';
import { isValidAgentContext, useAgentContext } from '../lib/agentContext';
import { ExistsStep } from '../steps/StatusSteps';
import type { AgentContext } from '../types';
import styles from '../registration.module.css';

const NEEDS = ['key', 'contacts', 'requisites'] as const;
const TROUBLES = ['noEimzo', 'blocked', 'noKey', 'expired'] as const;

const EIMZO_SITE = 'https://e-imzo.soliq.uz';

/** Without E-IMZO the refusal comes in a second or two; a longer wait means a question is left unanswered. */
const SLOW_MS = 4_000;

/**
 * E-IMZO is being looked for. The browser may be asking to let the site reach this computer, and the
 * socket waits for that answer: it stays open, so that «Allow» continues by itself, and the page says why.
 */
function EimzoSearch() {
  const { t } = useTranslation(['registration', 'common']);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), SLOW_MS);
    return () => window.clearTimeout(timer);
  }, []);

  if (slow) {
    return (
      <Alert
        type="warning"
        showIcon
        title={t('key.slowTitle')}
        description={t('key.slowText')}
        action={
          <Button size="small" href={EIMZO_SITE} target="_blank" rel="noreferrer">
            {t('key.download')}
          </Button>
        }
      />
    );
  }
  return (
    <Flex align="center" gap={12} role="status">
      <Spin size="small" />
      <Typography.Text>{t('common:eds.searchingKeys')}</Typography.Text>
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

  if (available.isPending || (available.data && certs.isPending)) return <EimzoSearch />;

  const unusable = available.error ?? certs.error;
  if (unusable || !available.data) {
    return (
      <Alert
        type="warning"
        showIcon
        title={unusable ? t(`common:${edsErrorKey(unusable)}`) : t('key.noEimzoTitle')}
        description={
          <Flex vertical gap={12}>
            {!unusable && t('key.noEimzoText')}
            <Flex gap={8} wrap>
              <Button
                type="primary"
                loading={available.isFetching || certs.isFetching}
                onClick={() => void (available.data ? certs : available).refetch()}
              >
                {t('common:eds.retry')}
              </Button>
              {!unusable && (
                <Button href={EIMZO_SITE} target="_blank" rel="noreferrer">
                  {t('key.download')}
                </Button>
              )}
            </Flex>
          </Flex>
        }
      />
    );
  }

  return (
    <Flex vertical gap={16}>
      <Flex justify="space-between" align="center" gap={8} wrap>
        <Typography.Text strong>{t('key.choose')}</Typography.Text>
        <Pill tone="success">{t('key.eimzoReady')}</Pill>
      </Flex>
      <CertificatePicker
        certificates={list}
        value={chosen?.id}
        onChange={setSelected}
        label={t('key.choose')}
        mark={(cert) => {
          const tag = tagOf(cert);
          return tag && !cert.expired && <Pill tone="info">{t(`key.tag.${tag}`)}</Pill>;
        }}
      />

      {!list.length && (
        <Alert
          type="warning"
          showIcon
          title={t('key.noKeyTitle')}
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

      <div className={styles.note}>
        <div className={styles.noteText}>
          <Typography.Text strong>{t('key.notListedTitle')}</Typography.Text>
          <div className={styles.hint}>{t('key.notListedText')}</div>
        </div>
        <Button
          icon={<CopyOutlined />}
          onClick={() =>
            void navigator.clipboard
              .writeText(window.location.href)
              .then(() => feedback.success(t('key.linkCopied')))
          }
        >
          {t('key.copyLink')}
        </Button>
      </div>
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
      <div className={styles.flow}>
        <RegistrationSteps current={0} />
        <ExistsStep {...exists} />
      </div>
    );
  }

  return (
    <div className={styles.flow}>
      <RegistrationSteps current={0} />
      <StepIntro title={t('key.title')} text={t('key.badge')} />
      <div className={`${styles.grid} ${styles.even}`}>
        <Card>
          <Flex vertical gap={16}>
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

        <Card>
          <h3 className={styles.sideTitle}>{t('key.needsTitle')}</h3>
          <ol className={styles.numbered}>
            {NEEDS.map((key, i) => (
              <li key={key} style={{ display: 'contents' }}>
                <span className={styles.num}>{i + 1}</span>
                <span>{t(`key.needs.${key}`)}</span>
              </li>
            ))}
          </ol>
          <h3 className={styles.sideTitle}>{t('key.troubleTitle')}</h3>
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
