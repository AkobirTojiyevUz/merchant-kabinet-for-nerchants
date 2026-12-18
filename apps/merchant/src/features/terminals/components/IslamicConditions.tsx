import { Button, Flex, Select, Table, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import type { InstallmentTerm } from '@/shared/types/domain';
import type { IslamicCondition } from '@/shared/types/entities';
import { useConditionChange } from '../hooks';
import { useTermLabel } from '../labels';
import { useProductInfo } from '@/features/products/api';

interface Props {
  tid: string;
  conditions: IslamicCondition[];
  editable: boolean;
}

/** Islamic installment terms on one terminal; every change is signed by the owner. */
export function IslamicConditions({ tid, conditions, editable }: Props) {
  const { t } = useTranslation('terminals');
  const termLabel = useTermLabel();
  const change = useConditionChange(tid, (term) => termLabel(term as InstallmentTerm));
  const [toAdd, setToAdd] = useState<InstallmentTerm>();

  const info = useProductInfo('islamic');
  const free = (info?.terms ?? []).filter((term) => !conditions.some((c) => c.term === term));

  return (
    <Flex vertical gap={12}>
      <Typography.Text strong>{t('conditions.title')}</Typography.Text>
      <Table<IslamicCondition>
        size="small"
        rowKey="term"
        pagination={false}
        dataSource={conditions}
        columns={[
          { key: 'term', title: t('conditions.columns.term'), render: (_, c) => termLabel(c.term) },
          {
            key: 'rate',
            title: t('conditions.columns.rate'),
            render: () => <span className="muted">{t('conditions.rate')}</span>,
          },
          {
            key: 'source',
            title: t('conditions.columns.source'),
            render: (_, c) => t(`conditions.source.${c.source}`),
          },
          {
            key: 'status',
            title: t('conditions.columns.status'),
            render: (_, c) => <StatusBadge group="condition" value={c.status} />,
          },
          {
            key: 'actions',
            title: t('conditions.columns.actions'),
            align: 'right',
            render: (_, c) => {
              if (c.source === 'default') return <span className="muted">{t('conditions.locked')}</span>;
              if (!editable || c.status !== 'active') return null;
              return (
                <Flex gap={6} justify="flex-end" wrap>
                  {free[0] && (
                    <Button
                      size="small"
                      onClick={() => change.mutate({ op: 'swap', term: c.term, newTerm: free[0] })}
                    >
                      {t('conditions.swap', { term: termLabel(free[0]) })}
                    </Button>
                  )}
                  <Button size="small" danger onClick={() => change.mutate({ op: 'remove', term: c.term })}>
                    {t('conditions.remove')}
                  </Button>
                </Flex>
              );
            },
          },
        ]}
      />
      {editable && free.length > 0 && (
        <Flex gap={8} wrap>
          <Select<InstallmentTerm>
            value={toAdd}
            onChange={setToAdd}
            placeholder={t('conditions.addPlaceholder')}
            options={free.map((term) => ({ value: term, label: termLabel(term) }))}
            style={{ minWidth: 200 }}
          />
          <Button
            type="primary"
            disabled={!toAdd}
            loading={change.isPending}
            onClick={() =>
              toAdd && change.mutate({ op: 'add', term: toAdd }, { onSuccess: () => setToAdd(undefined) })
            }
          >
            {t('conditions.add')}
          </Button>
        </Flex>
      )}
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        {t('conditions.note')}
      </Typography.Text>
    </Flex>
  );
}
