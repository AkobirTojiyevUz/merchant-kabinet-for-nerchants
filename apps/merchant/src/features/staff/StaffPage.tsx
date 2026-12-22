import { PlusOutlined } from '@ant-design/icons';
import { PageHeader } from '@uzcard/ui';
import { Button } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useSearchParams } from 'react-router';
import { cabinetPath, type SectionKey } from '@/app/sections';
import type { Member } from './api';
import { MembersTab } from './components/MembersTab';

/** Former tabs of this page, now sections of their own: old links keep working. */
const MOVED: Record<string, SectionKey> = { roles: 'roles', log: 'staffLog', owner: 'owner' };

export function StaffPage() {
  const { t } = useTranslation('staff');
  const [params] = useSearchParams();
  const [drawer, setDrawer] = useState<Member | 'new' | null>(null);
  const moved = MOVED[params.get('tab') ?? ''];
  if (moved) return <Navigate to={cabinetPath(moved)} replace />;

  return (
    <div className="page">
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setDrawer('new')}>
            {t('invite')}
          </Button>
        }
      />
      <MembersTab drawer={drawer} setDrawer={setDrawer} />
    </div>
  );
}
