import { useQuery, useQueryClient } from '@tanstack/react-query';
import { feedback, formatDate, formatInn } from '@uzcard/ui';
import { Alert, Button, Card, Col, Flex, Radio, Row, Select, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { eds } from '@/shared/eds/client';
import { useSignedAction } from '@/shared/eds/useSignedAction';
import { sessionKeys, useMerchantId, useSession } from '@/shared/session/useSession';
import { Pill } from '@/shared/ui/StatusBadge';
import { staffApi, staffKeys, staffQueries, type OwnerChangeInput } from '../api';

/** A sole proprietor owns the cabinet in person: nobody else has a key with their PINFL. */
export function OwnerTab() {
  const { t } = useTranslation('staff');
  const { taxIdType } = useSession();
  if (taxIdType === 'PINFL')
    return <Alert type="info" showIcon title={t('owner.soleTitle')} description={t('owner.soleText')} />;
  return <OwnerChange />;
}

/** New director with a key for the same INN takes over; offers and terminals stay as they are. */
function OwnerChange() {
  const { t } = useTranslation('staff');
  const merchantId = useMerchantId();
  const { membership } = useSession();
  const inn = membership?.inn ?? '';
  const members = useQuery(staffQueries.members(merchantId));
  const certs = useQuery({ queryKey: ['eds', 'certificates'], queryFn: eds.certificates, retry: false });
  const [certificateId, setCertificateId] = useState<string>();
  const [previousOwner, setPreviousOwner] = useState<OwnerChangeInput['previousOwner']>('manager');

  const owner = members.data?.find((m) => m.isOwner);
  const usable = (certs.data ?? []).filter((c) => !c.expired && c.kind === 'director');
  const chosen = usable.find((c) => c.id === certificateId);
  const innMismatch = !!chosen && chosen.inn !== inn;

  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const change = useSignedAction({
    signing: ({ input }: { input: OwnerChangeInput; holder: string }) => ({
      action: 'ownerChange',
      params: { previousOwner: input.previousOwner },
    }),
    items: ({ holder }) => [t('owner.signItem', { name: holder, inn: formatInn(inn) })],
    run: ({ input }, signed) => staffApi.changeOwner(merchantId, { ...input, certificateId }, signed),
    onSuccess: async () => {
      feedback.success(t('toast.ownerChanged'));
      // the signed-in person is no longer the owner: leave the owner's section and re-read their rights
      await navigate('/cabinet');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: staffKeys.all(merchantId) }),
        queryClient.invalidateQueries({ queryKey: sessionKeys.me }),
      ]);
    },
  });

  const submit = () => chosen && change.mutate({ input: { previousOwner }, holder: chosen.holder });

  return (
    <Row gutter={[16, 16]} align="top">
      <Col xs={24} xl={16}>
        <Card title={t('owner.title')}>
          <Flex vertical gap={16}>
            <Typography.Text type="secondary">{t('owner.subtitle')}</Typography.Text>
            {owner && (
              <Typography.Text>
                {t('owner.current')} <b>{owner.name}</b>
              </Typography.Text>
            )}

            <div>
              <Typography.Text strong>{t('owner.keyTitle')}</Typography.Text>
              <Typography.Paragraph type="secondary">
                {t('owner.keyHint', { inn: formatInn(inn) })}
              </Typography.Paragraph>
              {certs.isError && <Alert type="warning" showIcon title={t('owner.noEimzo')} />}
              <Radio.Group
                value={certificateId}
                onChange={(e) => setCertificateId(e.target.value as string)}
                style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
              >
                {usable.map((c) => (
                  <Radio key={c.id} value={c.id}>
                    <Flex gap={8} wrap align="center">
                      <span>{c.holder}</span>
                      <span className="muted">
                        {[c.orgName, c.inn && formatInn(c.inn), formatDate(c.validTo)]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                      <Pill tone={c.inn === inn ? 'success' : 'danger'}>
                        {t(c.inn === inn ? 'owner.innMatch' : 'owner.innOther')}
                      </Pill>
                    </Flex>
                  </Radio>
                ))}
              </Radio.Group>
            </div>

            {innMismatch && <Alert type="error" showIcon title={t('owner.innError')} />}

            {chosen && !innMismatch && (
              <Card size="small" title={t('owner.whatHappens')}>
                <Flex vertical gap={8}>
                  <span>{t('owner.becomesOwner', { name: chosen.holder })}</span>
                  <Flex gap={8} align="center" wrap>
                    <span>{t('owner.previous', { name: owner?.name ?? '' })}</span>
                    <Select<OwnerChangeInput['previousOwner']>
                      value={previousOwner}
                      onChange={setPreviousOwner}
                      style={{ width: 240 }}
                      options={(['manager', 'disabled'] as const).map((v) => ({
                        value: v,
                        label: t(`owner.fate.${v}`),
                      }))}
                    />
                  </Flex>
                  <span className="muted">{t('owner.unchanged')}</span>
                </Flex>
              </Card>
            )}

            <Button
              type="primary"
              style={{ alignSelf: 'flex-start' }}
              disabled={!chosen || innMismatch}
              loading={change.isPending}
              onClick={submit}
            >
              {t('owner.sign')}
            </Button>
          </Flex>
        </Card>
      </Col>
      <Col xs={24} xl={8}>
        <Card title={t('owner.rulesTitle')}>
          <Typography.Text type="secondary">{t('owner.rules')}</Typography.Text>
        </Card>
      </Col>
    </Row>
  );
}
