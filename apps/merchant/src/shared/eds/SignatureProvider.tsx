import { SafetyCertificateOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Caption, describeError, formatDate, formatInn } from '@uzcard/ui';
import { Alert, Button, Flex, Modal, Radio, Spin, Typography } from 'antd';
import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { taxIdTypeOf } from '@/shared/taxId';
import { eds, EdsError, taxIdOfKey, type Certificate } from './client';
import { edsErrorKey, SignatureContext, type SignRequest, type SignResult } from './useSignature';

interface Pending {
  request: SignRequest;
  resolve: (result: SignResult) => void;
  reject: (error: EdsError) => void;
}

function CertificateLabel({ cert }: { cert: Certificate }) {
  const { t } = useTranslation('common');
  return (
    <Flex vertical>
      <Typography.Text strong>{`${cert.holder} — ${t(`eds.kind.${cert.kind}`)}`}</Typography.Text>
      <Caption>
        {[
          cert.orgName,
          cert.inn
            ? t('inn', { inn: formatInn(cert.inn) })
            : cert.pinflMasked && t('inn', { context: 'PINFL', inn: cert.pinflMasked }),
          t('eds.validTo', { date: formatDate(cert.validTo) }),
        ]
          .filter(Boolean)
          .join(' · ')}
      </Caption>
    </Flex>
  );
}

function SignDialog({ pending, onDone }: { pending: Pending; onDone: () => void }) {
  const { t } = useTranslation('common');
  const { request } = pending;
  const [picked, setPicked] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const certs = useQuery({ queryKey: ['eds', 'certificates'], queryFn: eds.certificates, retry: false });
  const usable = useMemo(
    () => (certs.data ?? []).filter((c) => !c.expired && (!request.taxId || taxIdOfKey(c) === request.taxId)),
    [certs.data, request.taxId],
  );
  const certificateId = picked ?? usable[0]?.id;

  const submit = async () => {
    if (!certificateId) return;
    setBusy(true);
    setError(null);
    try {
      const document = await request.document();
      const signature = await eds.sign(certificateId, document.text, document.encoding);
      pending.resolve({ signature, certificateId, documentId: document.id });
      onDone();
    } catch (e) {
      // The document comes from our API, the signature from E-IMZO: each explains its own failure.
      setError(e instanceof EdsError ? t(edsErrorKey(e)) : describeError(e));
    } finally {
      setBusy(false);
    }
  };

  const cancel = () => {
    pending.reject(new EdsError('cancelled'));
    onDone();
  };

  return (
    <Modal
      open
      width={520}
      title={
        <Flex align="center" gap={8}>
          <SafetyCertificateOutlined />
          {t('eds.title')}
        </Flex>
      }
      okText={t('eds.sign')}
      cancelText={t('eds.cancel')}
      okButtonProps={{ loading: busy, disabled: !certificateId }}
      onOk={() => void submit()}
      onCancel={busy ? undefined : cancel}
      mask={{ closable: false }}
      destroyOnHidden
    >
      {busy ? (
        <Flex vertical align="center" gap={8} style={{ padding: '24px 0', textAlign: 'center' }}>
          <Spin />
          <Typography.Text strong>{t('eds.confirmInEimzo')}</Typography.Text>
          <Typography.Text type="secondary">{t('eds.confirmInEimzoHint')}</Typography.Text>
        </Flex>
      ) : (
        <Flex vertical gap={16}>
          <div>
            <Typography.Text type="secondary">{request.title ?? t('eds.whatYouSign')}</Typography.Text>
            <ul style={{ margin: '6px 0 0', paddingInlineStart: 20 }}>
              {request.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          {certs.isPending && (
            <Flex align="center" gap={12}>
              <Spin size="small" />
              <Flex vertical>
                <Typography.Text>{t('eds.searchingKeys')}</Typography.Text>
                <Caption>{t('eds.searchingKeysHint')}</Caption>
              </Flex>
            </Flex>
          )}
          {(certs.isError || (certs.isSuccess && !usable.length)) && (
            <Alert
              type="warning"
              showIcon
              title={
                certs.isError
                  ? t(edsErrorKey(certs.error))
                  : t('eds.noKey', { context: taxIdTypeOf(null, request.taxId) })
              }
              action={
                <Button size="small" loading={certs.isFetching} onClick={() => void certs.refetch()}>
                  {t('eds.retry')}
                </Button>
              }
            />
          )}
          {error && <Alert type="error" showIcon title={error} />}

          {usable.length > 1 && (
            <div>
              <Typography.Text type="secondary">{t('eds.key')}</Typography.Text>
              <Radio.Group
                value={certificateId}
                onChange={(e) => setPicked(e.target.value as string)}
                style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 }}
              >
                {usable.map((c) => (
                  <Radio key={c.id} value={c.id}>
                    <CertificateLabel cert={c} />
                  </Radio>
                ))}
              </Radio.Group>
            </div>
          )}
          {usable.length === 1 && <CertificateLabel cert={usable[0]} />}
          {usable.length > 0 && (
            <Typography.Text type="secondary">{t('eds.passwordInEimzo')}</Typography.Text>
          )}
        </Flex>
      )}
    </Modal>
  );
}

/**
 * Renders the «Подпись ЭЦП · E-IMZO» dialog on demand. Features call
 * `useSignature().sign({ items, document })` and get a PKCS#7 signature to attach to their request.
 */
export function SignatureProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<Pending | null>(null);
  const busy = useRef(false);

  const sign = useCallback(
    (request: SignRequest) =>
      new Promise<SignResult>((resolve, reject) => {
        if (busy.current) {
          reject(new EdsError('failed', 'Another signature is in progress'));
          return;
        }
        busy.current = true;
        setPending({ request, resolve, reject });
      }),
    [],
  );

  const value = useMemo(() => ({ sign }), [sign]);

  return (
    <SignatureContext value={value}>
      {children}
      {pending && (
        <SignDialog
          pending={pending}
          onDone={() => {
            busy.current = false;
            setPending(null);
          }}
        />
      )}
    </SignatureContext>
  );
}
