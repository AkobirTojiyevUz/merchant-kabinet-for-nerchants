import { Button, Flex, Select, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Caption } from '@uzcard/ui';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import type { InstallmentTerm } from '@/shared/types/domain';
import type { IslamicCondition } from '@/shared/types/entities';
import { useConditionChange } from '../hooks';
import { useTermLabel } from '../labels';
import { useProductInfo } from '@/features/products/api';
import styles from './IslamicConditions.module.css';

interface Props {
  tid: string;
  conditions: IslamicCondition[];
  editable: boolean;
  /** A change was signed and sent. */
  onDone: () => void;
}

/** Islamic installment terms on one terminal; every change is signed by the owner. */
export function IslamicConditions({ tid, conditions, editable, onDone }: Props) {
  const { t } = useTranslation('terminals');
  const termLabel = useTermLabel();
  const change = useConditionChange(tid, (term) => termLabel(term as InstallmentTerm));
  const [toAdd, setToAdd] = useState<InstallmentTerm>();

  const info = useProductInfo('islamic');
  const free = (info?.terms ?? []).filter((term) => !conditions.some((c) => c.term === term));

  return (
    <Flex vertical gap={12}>
      <Typography.Text strong>{t('conditions.title')}</Typography.Text>
      <div className={styles.list}>
        {conditions.map((c) => (
          <div key={c.term} className={styles.row}>
            <div className={styles.term}>
              <span className={styles.termName}>{termLabel(c.term)}</span>
              <Caption>
                {t('conditions.rate')} · {t(`conditions.source.${c.source}`)}
              </Caption>
            </div>
            <StatusBadge group="condition" value={c.status} />
            {c.source === 'default' ? (
              <Caption>{t('conditions.locked')}</Caption>
            ) : (
              editable &&
              c.status === 'active' && (
                <div className={styles.actions}>
                  {free[0] && (
                    <Button
                      size="small"
                      onClick={() =>
                        change.mutate({ op: 'swap', term: c.term, newTerm: free[0] }, { onSuccess: onDone })
                      }
                    >
                      {t('conditions.swap', { term: termLabel(free[0]) })}
                    </Button>
                  )}
                  <Button
                    size="small"
                    danger
                    onClick={() => change.mutate({ op: 'remove', term: c.term }, { onSuccess: onDone })}
                  >
                    {t('conditions.remove')}
                  </Button>
                </div>
              )
            )}
          </div>
        ))}
      </div>{' '}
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
            onClick={() => toAdd && change.mutate({ op: 'add', term: toAdd }, { onSuccess: onDone })}
          >
            {t('conditions.add')}
          </Button>
        </Flex>
      )}
      <Caption>{t('conditions.note')}</Caption>
    </Flex>
  );
}
