import { CloseOutlined, CustomerServiceOutlined, SendOutlined } from '@ant-design/icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { formatDate, useAction } from '@uzcard/ui';
import { Badge, Button, Flex, Input, Typography } from 'antd';
import dayjs from 'dayjs';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMerchantId, useSession } from '@/shared/session/useSession';
import { supportApi, supportKeys, supportQueries } from './api';
import { onSupportChatOpen } from './events';
import styles from './SupportChat.module.css';

/** «Помощь»: floating button and chat panel with Uzcard support. */
export function SupportChat() {
  const { t } = useTranslation('support');
  const merchantId = useMerchantId();
  const { merchant } = useSession();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [replyAt, setReplyAt] = useState<string | null>(null);
  const [seenAt, setSeenAt] = useState(() => dayjs().toISOString());
  const listRef = useRef<HTMLDivElement>(null);

  const typing = !!replyAt && dayjs(replyAt).isAfter(dayjs().subtract(1, 'second'));
  const messages = useQuery(supportQueries.messages(merchantId, typing)).data ?? [];
  const unread = open ? 0 : messages.filter((m) => !m.fromMe && m.at > seenAt).length;

  useEffect(() => onSupportChatOpen(() => setOpen(true)), []);

  useEffect(() => {
    if (open) listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [open, messages.length, typing]);

  useEffect(() => {
    if (!replyAt) return;
    const timer = window.setTimeout(
      () => setReplyAt(null),
      Math.max(0, dayjs(replyAt).diff(dayjs())) + 1_600,
    );
    return () => window.clearTimeout(timer);
  }, [replyAt]);

  const send = useAction(supportApi.send, { invalidate: [supportKeys.messages(merchantId)] });

  const submit = () => {
    const text = draft.trim();
    if (!text || send.isPending) return;
    send.mutate(text, {
      onSuccess: (result) => {
        setDraft('');
        setReplyAt(result.replyAt);
      },
    });
  };

  const close = () => {
    setOpen(false);
    setSeenAt(dayjs().toISOString());
    void queryClient.invalidateQueries({ queryKey: supportKeys.messages(merchantId) });
  };

  if (!open) {
    return (
      <Badge count={unread} className={styles.fab}>
        <Button
          type="primary"
          shape="round"
          size="large"
          icon={<CustomerServiceOutlined />}
          aria-label={t('fab')}
          onClick={() => setOpen(true)}
        >
          {t('fab')}
        </Button>
      </Badge>
    );
  }

  const support = merchant?.support;

  return (
    <section className={styles.panel} aria-label={t('title')}>
      <header className={styles.header}>
        <Flex vertical style={{ minWidth: 0 }}>
          <b>{t('title')}</b>
          {support && (
            <span className={styles.headerMeta}>
              {[support.hours, support.phone, `Telegram ${support.telegram}`].join(' · ')}
            </span>
          )}
        </Flex>
        <Button
          type="text"
          icon={<CloseOutlined />}
          aria-label={t('minimize')}
          onClick={close}
          className={styles.close}
        />
      </header>

      <div className={styles.messages} ref={listRef} aria-live="polite">
        {messages.map((m) => (
          <div key={m.id} className={m.fromMe ? styles.mine : styles.theirs}>
            <div className={styles.bubble}>{m.text}</div>
            <span className={styles.time}>{formatDate(m.at, 'short')}</span>
          </div>
        ))}
        {typing && (
          <Typography.Text type="secondary" className={styles.typing}>
            {t('typing')}
          </Typography.Text>
        )}
      </div>

      <Flex gap={8} className={styles.composer}>
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onPressEnter={submit}
          placeholder={t('placeholder')}
          maxLength={1000}
          autoFocus
        />
        <Button
          type="primary"
          icon={<SendOutlined />}
          onClick={submit}
          loading={send.isPending}
          disabled={!draft.trim()}
        >
          {t('send')}
        </Button>
      </Flex>
    </section>
  );
}
