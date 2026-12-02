import { useQuery } from '@tanstack/react-query';
import { Pill, useAction } from '@uzcard/ui';
import { Button, Card, Flex, List, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useMerchantId, useSession } from '@/shared/session/useSession';
import { branchesApi, branchKeys, branchQueries } from '../api';
import type { BranchSuggestion } from '../types';
import { useBranchLabels } from '../useBranchLabels';

/** 2GIS matches for terminals that have no branch yet; nothing is saved without confirmation. */
export function SuggestionsCard() {
  const { t } = useTranslation('branches');
  const merchantId = useMerchantId();
  const navigate = useNavigate();
  const { refreshContext } = useSession();
  const labels = useBranchLabels();
  const query = useQuery(branchQueries.suggestions(merchantId));
  const invalidate = [branchKeys.all(merchantId)];

  const accept = useAction((s: BranchSuggestion) => branchesApi.acceptSuggestion(merchantId, s.key), {
    invalidate,
    success: (branch, s) =>
      t(s.match === 'existing' ? 'suggestions.bound' : 'suggestions.saved', { name: branch.name }),
  });
  const dismiss = useAction((key: string) => branchesApi.dismissSuggestion(merchantId, key), { invalidate });

  if (!query.data?.length) return null;

  const editLink = (s: BranchSuggestion) => {
    const params = new URLSearchParams({ tids: s.terminalIds.join(','), address: s.address, name: s.name });
    return s.branchId ? s.branchId : `new?${params.toString()}`;
  };

  return (
    <Card style={{ background: 'var(--brand-primary-soft)', borderColor: 'var(--tone-info-bg)' }}>
      <Typography.Title level={5} style={{ marginTop: 0 }}>
        {t('suggestions.title')}
      </Typography.Title>
      <Typography.Paragraph type="secondary">{t('suggestions.subtitle')}</Typography.Paragraph>
      <List
        dataSource={query.data}
        renderItem={(s) => (
          <List.Item
            actions={[
              <Button
                key="accept"
                type="primary"
                size="small"
                loading={accept.isPending && accept.variables?.key === s.key}
                onClick={() => accept.mutate(s, { onSuccess: () => void refreshContext() })}
              >
                {t(s.match === 'existing' ? 'suggestions.bind' : 'suggestions.save')}
              </Button>,
              <Button key="edit" size="small" onClick={() => void navigate(editLink(s))}>
                {t('suggestions.edit')}
              </Button>,
              <Button key="dismiss" size="small" type="text" onClick={() => dismiss.mutate(s.key)}>
                {t('suggestions.dismiss')}
              </Button>,
            ]}
          >
            <Flex vertical gap={4}>
              <Flex gap={8} wrap align="center">
                <Typography.Text strong>{s.name}</Typography.Text>
                <Pill tone="success">{t(`suggestions.match.${s.match}`)}</Pill>
              </Flex>
              <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                {[
                  s.address,
                  s.hours && labels.hours(s.hours),
                  s.match === 'directory' && t('suggestions.source'),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Typography.Text>
              <Typography.Text style={{ fontSize: 13 }}>
                {t('suggestions.terminals', { tids: s.terminalIds.join(', ') })}
              </Typography.Text>
            </Flex>
          </List.Item>
        )}
      />
    </Card>
  );
}
