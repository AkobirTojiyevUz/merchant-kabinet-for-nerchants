import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { App as AntApp, ConfigProvider } from 'antd';
import { useEffect, useMemo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { languageConfig } from '../i18n/languages';
import { feedback } from '../lib/feedback';
import type { Brand } from '../tokens/brands';
import { createTheme } from './createTheme';
import { cssVariables } from './cssVariables';
import '../styles/fonts.css';
import '../styles/base.css';

/** Every table cell gets `uz-cell`: base.css draws the column grid lines between neighbours. */
const TABLE_CONFIG = {
  classNames: { header: { cell: 'uz-cell' }, body: { cell: 'uz-cell' } },
};

function FeedbackBridge() {
  const { message } = AntApp.useApp();
  useEffect(() => feedback.register(message), [message]);
  return null;
}

interface Props {
  brand: Brand;
  queryClient: QueryClient;
  children: ReactNode;
}

/** Theme (antd + CSS variables), locale, toasts and data layer for an app. */
export function AppProviders({ brand, queryClient, children }: Props) {
  const { i18n } = useTranslation();
  const theme = useMemo(() => createTheme(brand), [brand]);
  const variables = useMemo(() => cssVariables(brand), [brand]);

  return (
    <ConfigProvider theme={theme} locale={languageConfig(i18n.language).antd} table={TABLE_CONFIG}>
      <style>{variables}</style>
      <AntApp>
        <FeedbackBridge />
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      </AntApp>
    </ConfigProvider>
  );
}
