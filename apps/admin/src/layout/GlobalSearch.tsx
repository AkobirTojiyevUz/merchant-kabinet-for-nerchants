import { Input } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useAuth } from '@/shared/auth/useAuth';
import { feedback, unwrap } from '@uzcard/ui';
import { http } from '@/shared/api';

interface SearchHit {
  type: 'merchant';
  id: string;
}

export function GlobalSearch() {
  const { t } = useTranslation();
  const { can } = useAuth();
  const navigate = useNavigate();
  const [value, setValue] = useState('');
  const [loading, setLoading] = useState(false);

  if (!can('merchants.view')) return null;

  const search = async (raw: string) => {
    const query = raw.trim();
    if (!query) return;
    setLoading(true);
    try {
      const hit = await unwrap(http.get<SearchHit>('/search', { params: { q: query } }));
      await navigate(`/merchants/${hit.id}`);
      setValue('');
    } catch {
      feedback.info(t('header.searchNotFound', { query }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Input.Search
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onSearch={(q) => void search(q)}
      placeholder={t('header.searchPlaceholder')}
      aria-label={t('header.searchPlaceholder')}
      loading={loading}
      allowClear
      style={{ maxWidth: 480 }}
    />
  );
}
