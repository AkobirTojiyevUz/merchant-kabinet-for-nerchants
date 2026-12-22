import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { App as AntApp, ConfigProvider } from 'antd';
import { useEffect, useMemo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { languageConfig } from '../i18n/languages';
import { feedback } from '../lib/feedback';
import type { BrandTheme } from '../tokens/brands';
import { useMediaQuery } from '../lib/useMediaQuery';
import { createTheme, PHONE_QUERY } from './createTheme';
import { cssVariables } from './cssVariables';
import { ThemeModeProvider, useThemeMode } from './themeMode';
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
  brand: BrandTheme;
  queryClient: QueryClient;
  children: ReactNode;
}

function ThemedApp({ brand, queryClient, children }: Props) {
  const { i18n } = useTranslation();
  const { mode } = useThemeMode();
  const colors = brand[mode];
  const touch = useMediaQuery(PHONE_QUERY);
  const theme = useMemo(() => createTheme(colors, mode, touch), [colors, mode, touch]);
  const variables = useMemo(() => cssVariables(colors, mode), [colors, mode]);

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

/** Theme (antd + CSS variables, light or dark), locale, toasts and data layer for an app. */
export function AppProviders(props: Props) {
  return (
    <ThemeModeProvider>
      <ThemedApp {...props} />
    </ThemeModeProvider>
  );
}
