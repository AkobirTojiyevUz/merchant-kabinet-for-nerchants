import { useQuery } from '@tanstack/react-query';
import {
  feedback,
  normalizePhone,
  PageHeader,
  PhoneInput,
  phoneInputMask,
  QueryState,
  useAction,
} from '@uzcard/ui';
import { Button, Card, Col, Flex, Form, Input, Row, Select, Skeleton, Typography } from 'antd';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { profileQueries } from '@/features/profile/api';
import { useSubcategory } from '@/shared/categories/api';
import { useMerchantId, useSession } from '@/shared/session/useSession';
import type { Branch } from '@/shared/types/entities';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { branchesApi, branchKeys, branchQueries } from './api';
import { ArchivePanel } from './components/ArchivePanel';
import { HoursField } from './components/HoursField';
import { LocationField } from './components/LocationField';
import { PhotosField } from './components/PhotosField';
import { PublicationChecklist } from './components/PublicationChecklist';
import { TerminalsField } from './components/TerminalsField';
import { emptyHours, hoursValid } from './hours';
import type { BranchInput, TerminalOption } from './types';
import { CITIES, useBranchLabels } from './useBranchLabels';
import styles from './BranchFormPage.module.css';

function Section({ title, children }: { title: ReactNode; children: ReactNode }) {
  return <Card title={title}>{children}</Card>;
}

/** New-branch defaults from the query string: 2GIS suggestions and the first-run setup link here. */
function useDraftDefaults(options: TerminalOption[]): BranchInput {
  const [params] = useSearchParams();
  const { merchant } = useSession();
  const preselectUnbound = params.get('preselect') === 'unbound';
  const tids = params.get('tids')?.split(',').filter(Boolean) ?? [];

  return {
    name: params.get('name') ?? (preselectUnbound ? (merchant?.tradeName ?? '') : ''),
    city: CITIES[0].value,
    address: params.get('address') ?? '',
    phone: null,
    description: null,
    hours: emptyHours(),
    location: null,
    terminalIds: preselectUnbound ? options.filter((o) => !o.branchId).map((o) => o.tid) : tids,
  };
}

const toInput = (b: Branch): BranchInput => ({
  name: b.name,
  city: b.city,
  address: b.address,
  phone: b.phone,
  description: b.description,
  hours: b.hours,
  location: b.location,
  terminalIds: [],
});

function BranchForm({ branch, options }: { branch: Branch | null; options: TerminalOption[] }) {
  const { t } = useTranslation(['branches', 'ui']);
  const merchantId = useMerchantId();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { merchant, refreshContext } = useSession();
  const labels = useBranchLabels();
  const subcategory = useSubcategory();
  const profile = useQuery(profileQueries.profile(merchantId));
  const siblings = useQuery(branchQueries.list(merchantId, { filter: 'all' }));
  const draft = useDraftDefaults(options);
  const [form] = Form.useForm<BranchInput>();
  const [pinMissing, setPinMissing] = useState(false);
  const values = Form.useWatch([], form) as BranchInput | undefined;
  const initial = branch ? toInput(branch) : draft;
  const firstRun = params.get('preselect') === 'unbound';

  const save = useAction(
    (input: BranchInput) =>
      branch ? branchesApi.update(merchantId, branch.id, input) : branchesApi.create(merchantId, input),
    { invalidate: [branchKeys.all(merchantId)] },
  );

  const submit = (input: BranchInput) => {
    if (!input.location) {
      setPinMissing(true);
      feedback.error(t('form.pinRequired'));
      return;
    }
    if (!hoursValid(input.hours)) return;
    save.mutate(input, {
      onSuccess: (saved) => {
        void refreshContext();
        if (branch) return feedback.success(t('toast.saved'));
        if (firstRun && input.terminalIds.length) {
          feedback.success(t('toast.createdFirstRun'));
          return void navigate('/cabinet/terminals');
        }
        feedback.success(t('toast.created', { name: saved.name }));
        void navigate(`/cabinet/branches/${saved.id}`, { replace: true });
      },
    });
  };

  const watched = values ?? initial;
  const currentTerminals = branch
    ? [...branch.terminalIds, ...(watched.terminalIds ?? [])]
    : (watched.terminalIds ?? []);

  const saveButton = (
    <Button type="primary" htmlType="submit" block loading={save.isPending}>
      {t('ui:actions.save')}
    </Button>
  );

  return (
    <>
      <PageHeader
        back={{ to: '/cabinet/branches', label: t('title') }}
        title={branch ? branch.name : t('form.newTitle')}
        meta={
          branch && (
            <Flex gap={8} align="center">
              <StatusBadge group="branch" value={branch.publication.state} />
              {labels.reason(branch.publication) && (
                <span className="muted">{labels.reason(branch.publication)}</span>
              )}
            </Flex>
          )
        }
      />

      <Form<BranchInput>
        form={form}
        layout="vertical"
        requiredMark={false}
        initialValues={initial}
        onFinish={submit}
        onValuesChange={(changed) => 'location' in changed && setPinMissing(false)}
      >
        <Row gutter={[16, 16]} align="top">
          <Col xs={24} xl={16}>
            <Flex vertical gap={16}>
              <Section title={t('form.main')}>
                <Row gutter={16}>
                  <Col xs={24} md={12}>
                    <Form.Item
                      name="name"
                      label={t('form.name')}
                      rules={[{ required: true, whitespace: true, message: t('ui:form.required') }]}
                    >
                      <Input maxLength={80} />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={12}>
                    <Form.Item label={t('form.category')}>
                      <Input
                        disabled
                        value={
                          profile.data
                            ? t('form.categoryFromCard', {
                                category: subcategory(profile.data.category)?.name ?? '—',
                              })
                            : ''
                        }
                      />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={8}>
                    <Form.Item name="city" label={t('form.city')}>
                      <Select options={CITIES.map((c) => ({ value: c.value, label: t(`city.${c.key}`) }))} />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={16}>
                    <Form.Item
                      name="address"
                      label={t('form.address')}
                      rules={[{ required: true, whitespace: true, message: t('ui:form.required') }]}
                    >
                      <Input maxLength={160} />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={8}>
                    <Form.Item
                      name="phone"
                      label={t('form.phone')}
                      normalize={(value: string) =>
                        normalizePhone(value).length > 3 ? normalizePhone(value) : null
                      }
                      getValueProps={(value: string | null) => ({
                        value: value ? phoneInputMask(value) : undefined,
                      })}
                    >
                      <PhoneInput />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={16}>
                    <Form.Item name="description" label={t('form.description')}>
                      <Input.TextArea rows={2} maxLength={300} showCount />
                    </Form.Item>
                  </Col>
                </Row>
              </Section>

              <Section title={t('form.hours')}>
                <Form.Item name="hours" noStyle>
                  <HoursField />
                </Form.Item>
              </Section>

              <Section title={t('form.location')}>
                <Form.Item name="location" noStyle>
                  <LocationField
                    address={[watched.city, watched.address].filter(Boolean).join(', ')}
                    invalid={pinMissing}
                  />
                </Form.Item>
              </Section>

              <Section title={t('photos.title')}>
                {branch ? (
                  <PhotosField branch={branch} />
                ) : (
                  <Typography.Text type="secondary">{t('photos.afterSave')}</Typography.Text>
                )}
              </Section>

              <Section title={t('form.terminals')}>
                <Form.Item name="terminalIds" noStyle>
                  <TerminalsField options={options} branchId={branch?.id ?? null} />
                </Form.Item>
                <Typography.Paragraph type="secondary" style={{ margin: '12px 0 0', fontSize: 12 }}>
                  {t('form.terminalsNote')}
                </Typography.Paragraph>
              </Section>

              {branch && !branch.archived && (
                <ArchivePanel
                  branch={branch}
                  others={(siblings.data?.items ?? []).filter((b) => b.id !== branch.id && !b.archived)}
                />
              )}
            </Flex>
          </Col>

          <Col xs={24} xl={8} className={styles.aside}>
            <Card>
              <Flex vertical gap={16}>
                <PublicationChecklist
                  hours={watched.hours ?? initial.hours}
                  hasLocation={!!watched.location}
                  terminalIds={currentTerminals}
                  options={options}
                  blocked={merchant?.status === 'blocked'}
                  archived={!!branch?.archived}
                />
                <div className={styles.asideSave}>{saveButton}</div>
              </Flex>
            </Card>
          </Col>
        </Row>
        <div className={styles.saveBar}>{saveButton}</div>
      </Form>
    </>
  );
}

export function BranchFormPage() {
  const { id } = useParams();
  const merchantId = useMerchantId();
  const terminals = useQuery(branchQueries.terminals(merchantId));
  const branch = useQuery({ ...branchQueries.detail(merchantId, id ?? ''), enabled: !!id });

  return (
    <div className="page">
      {!terminals.data ? (
        <Skeleton active paragraph={{ rows: 10 }} />
      ) : id ? (
        <QueryState query={branch}>
          {(b) => <BranchForm key={b.id} branch={b} options={terminals.data} />}
        </QueryState>
      ) : (
        <BranchForm branch={null} options={terminals.data} />
      )}
    </div>
  );
}
