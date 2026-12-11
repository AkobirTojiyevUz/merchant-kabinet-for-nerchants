import { useQuery } from '@tanstack/react-query';
import {
  Button,
  Card,
  Col,
  Empty,
  Flex,
  Input,
  Popconfirm,
  Row,
  Segmented,
  Skeleton,
  Typography,
} from 'antd';
import { formatDate, PageHeader, QueryState, useAction, useUrlFilters } from '@uzcard/ui';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { supportApi, supportKeys, supportQueries } from './api';
import type { Ticket, TicketStatus, TicketSummary } from './types';
import styles from './SupportPage.module.css';

const QUICK_REPLIES = ['retry', 'branch', 'bank'] as const;

function TicketList({
  tickets,
  selectedId,
  onSelect,
}: {
  tickets: TicketSummary[];
  selectedId?: string;
  onSelect: (id: string) => void;
}) {
  const { t } = useTranslation('support');
  if (!tickets.length) return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('emptyList')} />;

  return (
    <Flex vertical gap={2}>
      {tickets.map((ticket) => (
        <button
          key={ticket.id}
          type="button"
          className={ticket.id === selectedId ? `${styles.ticket} ${styles.selected}` : styles.ticket}
          onClick={() => onSelect(ticket.id)}
        >
          <span className={styles.ticketHead}>
            <b>{ticket.merchantName}</b>
            <span className="muted" style={{ fontSize: 12, flex: 'none' }}>
              {formatDate(ticket.lastMessage.at, 'short')}
            </span>
          </span>
          <span style={{ fontSize: 13 }}>{ticket.topic}</span>
          <span className={styles.preview}>{ticket.lastMessage.text}</span>
        </button>
      ))}
    </Flex>
  );
}

function Conversation({ ticket, onClosed }: { ticket: Ticket; onClosed: () => void }) {
  const { t } = useTranslation(['support', 'ui']);
  const navigate = useNavigate();
  const [draft, setDraft] = useState('');
  const threadEnd = useRef<HTMLDivElement>(null);
  const invalidate = [supportKeys.all, ['navigation']] as const;
  const reply = useAction(supportApi.reply, { invalidate });
  const close = useAction(supportApi.close, { invalidate, success: t('closed') });
  const open = ticket.status === 'open';

  useEffect(() => {
    threadEnd.current?.scrollIntoView({ block: 'nearest' });
  }, [ticket.messages.length]);

  const send = () => reply.mutate({ id: ticket.id, text: draft.trim() }, { onSuccess: () => setDraft('') });

  return (
    <Card
      title={
        <Flex vertical style={{ minWidth: 0, paddingBlock: 8 }}>
          <span>{ticket.merchantName}</span>
          <Typography.Text type="secondary" style={{ fontSize: 12, fontWeight: 400 }} ellipsis>
            {`${ticket.author.name} · ${t(`role.${ticket.author.role}`)} · ${ticket.topic}`}
          </Typography.Text>
        </Flex>
      }
      extra={
        <Flex gap={8} wrap justify="end">
          <Button size="small" onClick={() => navigate(`/merchants/${ticket.merchantId}`)}>
            {t('merchantCard')}
          </Button>
          {open && (
            <Popconfirm
              title={t('closeConfirm')}
              onConfirm={() => close.mutateAsync(ticket.id).then(onClosed)}
            >
              <Button size="small">{t('close')}</Button>
            </Popconfirm>
          )}
        </Flex>
      }
    >
      <div className={styles.thread} aria-live="polite">
        {ticket.messages.map((message) => (
          <div
            key={message.id}
            className={
              message.from === 'support' ? `${styles.message} ${styles.fromSupport}` : styles.message
            }
          >
            {message.text}
            <div className={styles.messageMeta}>
              {formatDate(message.at, 'dateTime')}
              {message.from === 'support' && ` · ${message.by ?? t('supportTeam')}`}
            </div>
          </div>
        ))}
        <div ref={threadEnd} />
      </div>

      {open ? (
        <Flex vertical gap={10} style={{ marginTop: 16 }}>
          <Flex gap={6} wrap>
            {QUICK_REPLIES.map((key) => (
              <Button key={key} size="small" shape="round" onClick={() => setDraft(t(`quick.${key}`))}>
                {t(`quick.${key}`)}
              </Button>
            ))}
          </Flex>
          <Flex gap={8}>
            <Input.TextArea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={t('replyPlaceholder')}
              autoSize={{ minRows: 1, maxRows: 5 }}
              maxLength={1000}
              aria-label={t('replyPlaceholder')}
            />
            <Button type="primary" disabled={!draft.trim()} loading={reply.isPending} onClick={send}>
              {t('send')}
            </Button>
          </Flex>
        </Flex>
      ) : (
        <Typography.Text type="secondary" style={{ display: 'block', marginTop: 16, fontSize: 13 }}>
          {t('closedNote')}
        </Typography.Text>
      )}
    </Card>
  );
}

function SelectedTicket({ id, onClosed }: { id: string; onClosed: () => void }) {
  const query = useQuery(supportQueries.ticket(id));
  return (
    <QueryState query={query}>{(ticket) => <Conversation ticket={ticket} onClosed={onClosed} />}</QueryState>
  );
}

export function SupportPage() {
  const { t } = useTranslation('support');
  const [filters, setFilters] = useUrlFilters({ status: 'open', ticket: '' });
  const { data: tickets, isPending } = useQuery(supportQueries.list());
  const status = filters.status as TicketStatus;
  const visible = (tickets ?? []).filter((ticket) => ticket.status === status);
  const selected = visible.find((ticket) => ticket.id === filters.ticket) ?? visible[0];
  const count = (value: TicketStatus) => (tickets ?? []).filter((ticket) => ticket.status === value).length;

  return (
    <div className="page">
      <PageHeader title={t('title')} description={t('description')} />
      {isPending ? (
        <Skeleton active paragraph={{ rows: 8 }} />
      ) : (
        <Row gutter={[16, 16]} align="top">
          <Col xs={24} lg={9} xl={8}>
            <Card styles={{ body: { padding: 8 } }}>
              <Segmented
                block
                value={status}
                onChange={(value) => setFilters({ status: String(value), ticket: '' })}
                options={(['open', 'closed'] as const).map((value) => ({
                  value,
                  label: t(`filter.${value}`, { count: count(value) }),
                }))}
                style={{ marginBottom: 8 }}
              />
              <TicketList
                tickets={visible}
                selectedId={selected?.id}
                onSelect={(ticket) => setFilters({ ticket })}
              />
            </Card>
          </Col>
          <Col xs={24} lg={15} xl={16}>
            {selected ? (
              <SelectedTicket
                key={selected.id}
                id={selected.id}
                onClosed={() => setFilters({ status: 'closed', ticket: selected.id })}
              />
            ) : (
              <Card>
                <Empty description={t('emptyList')} />
              </Card>
            )}
          </Col>
        </Row>
      )}
    </div>
  );
}
