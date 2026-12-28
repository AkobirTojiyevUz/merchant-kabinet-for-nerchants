import { useQuery } from '@tanstack/react-query';
import {
  Caption,
  feedback,
  normalizePhone,
  PageHeader,
  PhoneInput,
  phoneInputMask,
  QueryState,
  useAction,
  useListPath,
} from '@uzcard/ui';
import {
  Button,
  Card,
  Col,
  Flex,
  Form,
  Input,
  Row,
  Select,
  Skeleton,
  Switch,
  Typography,
  type FormItemProps,
} from 'antd';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { profileQueries } from '@/features/profile/api';
import { useSubcategory } from '@/shared/categories/api';
import { useMerchantId, useSession } from '@/shared/session/useSession';
import type { Branch } from '@/shared/types/entities';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { branchesApi, branchKeys, branchQueries } from './api';
import { BranchActions } from './components/BranchActions';
import { HoursField } from './components/HoursField';
import { LocationField } from './components/LocationField';
import { PhotosField } from './components/PhotosField';
import { PublicationChecklist } from './components/PublicationChecklist';
import { TerminalsField } from './components/TerminalsField';
import { emptyHours, hoursValid } from './hours';
import type { BranchInput, TerminalOption } from './types';
import { CITIES, districtsOf, placeFromAddress, useBranchLabels, type PinPlace } from './useBranchLabels';
import { features } from '@/config/env';
import styles from './BranchFormPage.module.css';

/** «Отсутствует» switches are form-only: the server stores an absent phone or description as null. */
type BranchFormValues = BranchInput & { noPhone: boolean; noDesc: boolean };

function Section({ title, children }: { title: ReactNode; children: ReactNode }) {
  return <Card title={title}>{children}</Card>;
}

/**
 * New-branch defaults from the query string: the first-run setup link and the
 * new-terminals flow (`tids`) open the form with terminals already ticked.
 */
function useDraftDefaults(options: TerminalOption[]): BranchFormValues {
  const [params] = useSearchParams();
  const { merchant } = useSession();
  const preselectUnbound = params.get('preselect') === 'unbound';
  const tids = params.get('tids')?.split(',').filter(Boolean) ?? [];

  return {
    name: preselectUnbound ? (merchant?.tradeName ?? '') : '',
    city: CITIES[0].value,
    district: null,
    address: '',
    phone: null,
    description: null,
    hours: emptyHours(),
    location: null,
    terminalIds: preselectUnbound ? options.filter((o) => !o.branchId).map((o) => o.tid) : tids,
    noPhone: false,
    noDesc: false,
  };
}

const toValues = (b: Branch): BranchFormValues => ({
  name: b.name,
  city: b.city,
  district: b.district,
  address: b.address,
  phone: b.phone,
  description: b.description,
  hours: b.hours,
  location: b.location,
  terminalIds: [],
  noPhone: !b.phone,
  noDesc: !b.description,
});

interface ContactProps {
  field: 'phone' | 'description';
  absent: 'noPhone' | 'noDesc';
  children: ReactNode;
  itemProps?: Omit<FormItemProps<BranchFormValues>, 'name' | 'rules' | 'children'>;
}

/** Phone and description are required for publication unless the merchant marks them «Отсутствует». */
function ContactField({ field, absent, children, itemProps }: ContactProps) {
  const { t } = useTranslation('branches');
  const form = Form.useFormInstance<BranchFormValues>();
  const off = Form.useWatch(absent, form);

  return (
    <div>
      <Flex justify="space-between" align="center" gap={8} style={{ marginBottom: 8 }}>
        <Typography.Text>{t(`form.${field}`)}</Typography.Text>
        <Flex gap={6} align="center">
          <Caption>{t('form.absent')}</Caption>
          <Form.Item name={absent} valuePropName="checked" noStyle>
            <Switch
              size="small"
              aria-label={t(`form.${field}Absent`)}
              onChange={(on) => on && form.setFieldValue(field, null)}
            />
          </Form.Item>
        </Flex>
      </Flex>
      {!off && (
        <Form.Item
          name={field}
          rules={[{ required: true, whitespace: true, message: t(`form.${field}Required`) }]}
          {...itemProps}
        >
          {children}
        </Form.Item>
      )}
    </div>
  );
}

function BranchForm({ branch, options }: { branch: Branch | null; options: TerminalOption[] }) {
  const { t } = useTranslation(['branches', 'ui']);
  const merchantId = useMerchantId();
  const navigate = useNavigate();
  const list = useListPath('/cabinet/branches');
  const [params] = useSearchParams();
  const { merchant, refreshContext } = useSession();
  const labels = useBranchLabels();
  const subcategory = useSubcategory();
  const profile = useQuery(profileQueries.profile(merchantId));
  const siblings = useQuery(branchQueries.list(merchantId, { filter: 'all' }));
  const draft = useDraftDefaults(options);
  const [form] = Form.useForm<BranchFormValues>();
  const [pinMissing, setPinMissing] = useState(false);
  /** Where the map pin is, by the geocoder: picks the city and district, then warns when they differ. */
  const [pinPlace, setPinPlace] = useState<PinPlace | null>(null);
  const values = Form.useWatch([], form) as BranchFormValues | undefined;
  const initial = branch ? toValues(branch) : draft;
  const firstRun = params.get('preselect') === 'unbound';
  const category = profile.data ? subcategory(profile.data.category) : undefined;
  const fromCard = (value: string | undefined) =>
    profile.data ? t('form.fromCard', { value: value ?? t('form.notChosen') }) : '';

  const save = useAction(
    (input: BranchInput) =>
      branch ? branchesApi.update(merchantId, branch.id, input) : branchesApi.create(merchantId, input),
    { invalidate: [branchKeys.all(merchantId)] },
  );

  const submit = ({ noPhone: _phone, noDesc: _desc, ...input }: BranchFormValues) => {
    if (!input.location) {
      setPinMissing(true);
      feedback.error(t('form.pinRequired'));
      return;
    }
    if (!hoursValid(input.hours)) return;
    save.mutate(input, {
      onSuccess: (saved) => {
        void refreshContext();
        if (!branch && firstRun && input.terminalIds.length) {
          feedback.success(t('toast.createdFirstRun'));
          return void navigate('/cabinet/terminals');
        }
        feedback.success(branch ? t('toast.saved') : t('toast.created', { name: saved.name }));
        void navigate(list);
      },
    });
  };

  const watched = values ?? initial;
  const hoursText = watched.hours && labels.hours(watched.hours);

  const onPlace = (address: string, picked: boolean) => {
    const place = placeFromAddress(address);
    setPinPlace(place);
    if (!picked || !place.city) return;
    const current = form.getFieldsValue(['city', 'district']) as Pick<BranchFormValues, 'city' | 'district'>;
    // a district the address does not name stays as chosen, unless the city itself changed
    form.setFieldsValue({
      city: place.city,
      district: place.district ?? (current.city === place.city ? current.district : null),
    });
  };

  const cityMismatch = !!pinPlace?.city && !!watched.city && watched.city !== pinPlace.city;
  const districtMismatch =
    !cityMismatch && !!pinPlace?.district && !!watched.district && watched.district !== pinPlace.district;
  const mismatchHelp = (field: 'city' | 'district') => {
    if (!pinPlace) return undefined;
    const name =
      field === 'city' ? labels.city(pinPlace.city) : labels.district(pinPlace.city, pinPlace.district ?? '');
    return (
      <span>
        {t(`form.${field}Mismatch`, { name })}{' '}
        <Typography.Link
          onClick={() =>
            form.setFieldsValue(
              field === 'city'
                ? { city: pinPlace.city, district: pinPlace.district }
                : { district: pinPlace.district },
            )
          }
        >
          {t('form.usePinPlace')}
        </Typography.Link>
      </span>
    );
  };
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
        back={{ to: list, label: t('title') }}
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
        extra={
          branch &&
          !branch.archived && (
            <BranchActions
              variant="buttons"
              branch={branch}
              others={(siblings.data?.items ?? []).filter((b) => b.id !== branch.id && !b.archived)}
              onDone={() => void navigate(list)}
            />
          )
        }
      />

      <Form<BranchFormValues>
        form={form}
        layout="vertical"
        scrollToFirstError={{ block: 'center' }}
        initialValues={initial}
        onFinish={submit}
        onFinishFailed={({ errorFields }) => {
          const first = errorFields[0]?.errors[0];
          if (first) feedback.error(first);
        }}
        onValuesChange={(changed: Partial<BranchFormValues>) => {
          if ('location' in changed) {
            setPinMissing(false);
            // the moved pin is resolved again; typed coordinates or a removed pin leave nothing to compare
            setPinPlace(null);
          }
          if ('city' in changed) form.setFieldValue('district', null);
        }}
      >
        <Row gutter={[16, 16]} align="top">
          <Col xs={24} xl={16}>
            <Flex vertical gap={16}>
              <Section title={t('form.main')}>
                <Form.Item
                  name="name"
                  label={t('form.name')}
                  rules={[{ required: true, whitespace: true, message: t('ui:form.required') }]}
                >
                  <Input maxLength={80} />
                </Form.Item>
                <Row gutter={16}>
                  <Col xs={24} md={12}>
                    <Form.Item label={t('form.category')}>
                      <Input disabled value={fromCard(category?.groupName)} />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={12}>
                    <Form.Item label={t('form.subcategory')}>
                      <Input disabled value={fromCard(category?.name)} />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={12}>
                    <Form.Item
                      name="city"
                      label={t('form.city')}
                      rules={[{ required: true, message: t('form.cityRequired') }]}
                      validateStatus={cityMismatch ? 'warning' : undefined}
                      help={cityMismatch ? mismatchHelp('city') : undefined}
                    >
                      <Select
                        placeholder={t('form.cityPlaceholder')}
                        options={CITIES.map((c) => ({ value: c.value, label: t(`city.${c.key}`) }))}
                      />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={12}>
                    <Form.Item
                      name="district"
                      label={t('form.district')}
                      rules={[{ required: true, message: t('form.districtRequired') }]}
                      validateStatus={districtMismatch ? 'warning' : undefined}
                      help={districtMismatch ? mismatchHelp('district') : undefined}
                    >
                      <Select
                        allowClear
                        disabled={!watched.city}
                        placeholder={t('form.districtPlaceholder')}
                        options={districtsOf(watched.city).map((key) => ({
                          value: key,
                          label: labels.district(watched.city, key),
                        }))}
                      />
                    </Form.Item>
                  </Col>
                </Row>
              </Section>

              <Section title={t('form.location')}>
                <Form.Item name="location" noStyle>
                  <LocationField
                    address={watched.address ?? ''}
                    onAddress={(address) => form.setFieldsValue({ address })}
                    onPlace={onPlace}
                    invalid={pinMissing}
                  />
                </Form.Item>
                <Form.Item
                  name="address"
                  label={t('form.address')}
                  extra={t('form.addressHint')}
                  rules={[{ required: true, whitespace: true, message: t('form.addressRequired') }]}
                  style={{ margin: '16px 0 0' }}
                >
                  <Input maxLength={160} placeholder={t('form.addressPlaceholder')} />
                </Form.Item>
              </Section>

              <Section title={t('form.contacts')}>
                <Row gutter={16}>
                  <Col xs={24} md={10}>
                    <ContactField
                      field="phone"
                      absent="noPhone"
                      itemProps={{
                        normalize: (value: string) =>
                          normalizePhone(value).length > 3 ? normalizePhone(value) : null,
                        getValueProps: (value: string | null) => ({
                          value: value ? phoneInputMask(value) : undefined,
                        }),
                      }}
                    >
                      <PhoneInput />
                    </ContactField>
                  </Col>
                  <Col xs={24} md={14}>
                    <ContactField field="description" absent="noDesc">
                      <Input.TextArea
                        rows={2}
                        maxLength={300}
                        showCount
                        placeholder={t('form.descriptionPlaceholder')}
                      />
                    </ContactField>
                  </Col>
                </Row>
              </Section>

              <Section title={t('form.hours')}>
                <Form.Item name="hours" noStyle>
                  <HoursField />
                </Form.Item>
                {/* the same line as in the branch list, so the two are easy to compare */}
                <Typography.Paragraph type="secondary" style={{ margin: '12px 0 0', fontSize: 13 }}>
                  {hoursText ? t('form.hoursShown', { hours: hoursText }) : t('form.hoursEmpty')}
                </Typography.Paragraph>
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
            </Flex>
          </Col>

          <Col xs={24} xl={8} className={styles.aside}>
            <Card>
              <Flex vertical gap={16}>
                <PublicationChecklist
                  hasLocation={!!watched.location}
                  hasPhoto={!!branch?.photos.some((p) => p.status === 'ok')}
                  terminalIds={currentTerminals}
                  options={options}
                  blocked={merchant?.status === 'blocked'}
                  archived={!!branch?.archived}
                  hidden={!!branch?.hidden}
                />
                <div className={styles.asideSave}>{saveButton}</div>
              </Flex>
            </Card>
          </Col>
        </Row>
        {/* the floating help button, when the chat is on, needs its corner */}
        <div className={styles.saveBar} style={features.supportChat ? { paddingInlineEnd: 148 } : undefined}>
          {saveButton}
        </div>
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
