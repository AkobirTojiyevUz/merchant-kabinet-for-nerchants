import { SafetyCertificateOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { formatDate, formatInn, unwrap } from '@uzcard/ui';
import { Alert, Flex, Form, Input, Modal, Radio, Spin, Typography } from 'antd';
import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { http } from '@/shared/api';
import { eds, EdsError, type Certificate } from './client';
import { SignatureContext, type SignRequest, type SignResult } from './useSignature';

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
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        {[
          cert.orgName,
          cert.inn && t('inn', { inn: formatInn(cert.inn) }),
          t('eds.validTo', { date: formatDate(cert.validTo) }),
        ]
          .filter(Boolean)
          .join(' · ')}
      </Typography.Text>
    </Flex>
  );
}

function SignDialog({ pending, onDone }: { pending: Pending; onDone: () => void }) {
  const { t } = useTranslation('common');
  const { request } = pending;
  const [form] = Form.useForm<{ certificateId: string; password: string }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const password = Form.useWatch('password', form);

  const certs = useQuery({ queryKey: ['eds', 'certificates'], queryFn: eds.certificates, retry: false });
  const usable = useMemo(
    () => (certs.data ?? []).filter((c) => !c.expired && (!request.inn || c.inn === request.inn)),
    [certs.data, request.inn],
  );

  const submit = async ({ certificateId, password: pwd }: { certificateId: string; password: string }) => {
    setBusy(true);
    setError(null);
    try {
      const { challenge } = await unwrap(
        http.post<{ challenge: string }>('/eds/challenge', { items: request.items }),
      );
      const signature = await eds.sign(certificateId, pwd, challenge);
      pending.resolve({ signature, certificateId });
      onDone();
    } catch (e) {
      setError(
        e instanceof EdsError && e.code === 'wrong_password' ? t('eds.wrongPassword') : t('eds.failed'),
      );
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
      okButtonProps={{ loading: busy, disabled: !usable.length || !password || password.length < 4 }}
      onOk={() => form.submit()}
      onCancel={busy ? undefined : cancel}
      mask={{ closable: false }}
      destroyOnHidden
    >
      {busy ? (
        <Flex vertical align="center" gap={8} style={{ padding: '24px 0' }}>
          <Spin />
          <Typography.Text strong>{t('eds.verifying')}</Typography.Text>
          <Typography.Text type="secondary">{t('eds.verifyingHint')}</Typography.Text>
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

          {certs.isError && <Alert type="warning" showIcon title={t('eds.notInstalled')} />}
          {certs.isSuccess && !usable.length && <Alert type="warning" showIcon title={t('eds.noKey')} />}
          {error && <Alert type="error" showIcon title={error} />}

          <Form
            form={form}
            layout="vertical"
            requiredMark={false}
            initialValues={{ certificateId: usable[0]?.id }}
            onFinish={(v) => void submit(v)}
            key={usable[0]?.id ?? 'none'}
          >
            <Form.Item
              name="certificateId"
              label={t('eds.key')}
              hidden={usable.length < 2}
              rules={[{ required: true }]}
            >
              <Radio.Group style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {usable.map((c) => (
                  <Radio key={c.id} value={c.id}>
                    <CertificateLabel cert={c} />
                  </Radio>
                ))}
              </Radio.Group>
            </Form.Item>
            {usable.length === 1 && (
              <div style={{ marginBottom: 16 }}>
                <CertificateLabel cert={usable[0]} />
              </div>
            )}
            <Form.Item
              name="password"
              label={t('eds.password')}
              rules={[{ required: true, message: t('eds.passwordRequired') }]}
            >
              <Input.Password placeholder="••••••••" autoComplete="off" autoFocus disabled={!usable.length} />
            </Form.Item>
          </Form>
        </Flex>
      )}
    </Modal>
  );
}

/**
 * Renders the «Подпись ЭЦП · E-IMZO» dialog on demand. Features call
 * `useSignature().sign({ items })` and get a PKCS#7 signature to attach to their request.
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
