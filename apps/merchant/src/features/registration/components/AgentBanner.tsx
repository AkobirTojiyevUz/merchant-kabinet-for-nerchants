import { PhoneOutlined } from '@ant-design/icons';
import { formatDate, initials } from '@uzcard/ui';
import { Avatar, Button, Card, Flex, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import type { AgentPreparation } from '../types';
import styles from '../registration.module.css';

/** The Uzcard manager who prepared the registration, with a call button. */
export function AgentBanner({ agent }: { agent: AgentPreparation }) {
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
