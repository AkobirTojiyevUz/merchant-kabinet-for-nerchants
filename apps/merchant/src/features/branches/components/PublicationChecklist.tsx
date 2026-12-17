import { Checklist } from '@uzcard/ui';
import { Flex, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import type { Hours } from '@/shared/types/entities';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import type { TerminalOption } from '../types';

interface Props {
  hours: Hours;
  hasLocation: boolean;
  /** At least one photo approved by the moderator. */
  hasPhoto: boolean;
  terminalIds: string[];
  options: TerminalOption[];
  blocked: boolean;
  archived: boolean;
  /** Taken off the app by the merchant: stays unpublished whatever else is ready. */
  hidden?: boolean;
}

/** What a branch still needs before buyers see it in the UZCARD app (same rule as the server). */
export function PublicationChecklist({
  hours,
  hasLocation,
  hasPhoto,
  terminalIds,
  options,
  blocked,
  archived,
  hidden = false,
}: Props) {
  const { t } = useTranslation('branches');
  const activeTerminal = options.some((o) => terminalIds.includes(o.tid) && o.bnpl === 'active');

  const items = [
    ...(blocked ? [{ key: 'blocked', label: t('checklist.notBlocked'), done: false }] : []),
    { key: 'hours', label: t('checklist.hours'), done: !!hours.weekdays },
    { key: 'location', label: t('checklist.location'), done: hasLocation },
    { key: 'photo', label: t('checklist.photo'), done: hasPhoto },
    { key: 'terminal', label: t('checklist.terminal'), done: activeTerminal },
  ];
  const visible = !archived && !hidden && items.every((i) => i.done);

  return (
    <Flex vertical gap={10}>
      <Flex align="center" gap={8} wrap>
        <Typography.Text strong>{t('checklist.title')}</Typography.Text>
        <StatusBadge group="branch" value={archived ? 'archived' : visible ? 'visible' : 'unpublished'} />
      </Flex>
      <Checklist items={items} />
      {hidden && !archived && (
        <Typography.Text type="warning" style={{ fontSize: 12 }}>
          {t('checklist.hidden')}
        </Typography.Text>
      )}
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        {t('checklist.propagation')}
      </Typography.Text>
    </Flex>
  );
}
