import { CaretDownOutlined, CheckOutlined } from '@ant-design/icons';
import { Caption, feedback, formatDate, formatInn } from '@uzcard/ui';
import { Dropdown, Flex, Grid, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useSession } from '@/shared/session/useSession';
import { taxIdTypeOf } from '@/shared/taxId';
import type { Membership } from '@/shared/types/domain';

/** Name with its INN/branch underneath; takes the free width of the header and shortens only past it. */
function EntityTitle({ name, caption }: { name: string; caption: string }) {
  const screens = Grid.useBreakpoint();
  return (
    <Flex vertical style={{ lineHeight: 1.3, minWidth: 0, maxWidth: 360 }}>
      <Typography.Text strong ellipsis style={{ fontSize: screens.md ? 15 : 14 }}>
        {name}
      </Typography.Text>
      <Typography.Text type="secondary" ellipsis style={{ fontSize: 12 }}>
        {caption}
      </Typography.Text>
    </Flex>
  );
}

/** Legal entity selector. Branch-scoped users see their entity and branch without a menu. */
export function EntitySwitcher() {
  const { t } = useTranslation('common');
  const navigate = useNavigate();
  const { me, membership, access, taxIdType, switchMerchant } = useSession();
  if (!me || !membership) return null;

  const roleLabel = (m: Membership) => (m.systemRole ? t(`role.${m.systemRole}`) : m.roleName);

  if (access.scoped) {
    return <EntityTitle name={membership.legalName} caption={membership.scopeLabel ?? ''} />;
  }

  const items = me.memberships.map((m) => ({
    key: m.merchantId,
    label: (
      <Flex justify="space-between" gap={12} style={{ maxWidth: 340 }}>
        <Flex vertical>
          <Typography.Text strong>{m.legalName}</Typography.Text>
          <Caption>
            {[
              t('inn', { context: taxIdTypeOf(m.taxIdType, m.inn), inn: formatInn(m.inn) }),
              roleLabel(m),
              m.offerDeadline && t('header.offerDue', { date: formatDate(m.offerDeadline) }),
            ]
              .filter(Boolean)
              .join(' · ')}
          </Caption>
        </Flex>
        {m.merchantId === membership.merchantId && <CheckOutlined style={{ color: 'var(--brand-accent)' }} />}
      </Flex>
    ),
  }));

  return (
    <Dropdown
      trigger={['click']}
      menu={{
        items: [
          { type: 'group', key: 'title', label: t('header.yourEntities'), children: items },
          { type: 'divider' },
          { key: 'add', label: t('header.addEntity') },
          {
            type: 'group',
            key: 'note',
            label: <Caption>{t('header.entityScopeNote')}</Caption>,
          },
        ],
        onClick: ({ key }) => {
          if (key === 'add') return feedback.info(t('header.addEntityHint'));
          if (key === membership.merchantId) return;
          switchMerchant(key);
          void navigate('/cabinet');
        },
      }}
    >
      <button
        type="button"
        aria-label={t('header.switchEntity')}
        style={{ all: 'unset', cursor: 'pointer', minWidth: 0, paddingBlock: 4 }}
      >
        <Flex align="center" gap={8} style={{ minWidth: 0 }}>
          <EntityTitle
            name={membership.legalName}
            caption={t('inn', { context: taxIdType, inn: formatInn(membership.inn) })}
          />
          <CaretDownOutlined style={{ fontSize: 11, color: 'var(--color-text-muted)' }} />
        </Flex>
      </button>
    </Dropdown>
  );
}
