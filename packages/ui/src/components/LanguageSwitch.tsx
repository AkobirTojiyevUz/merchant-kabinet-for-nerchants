import { Segmented } from 'antd';
import { useTranslation } from 'react-i18next';
import { LANGUAGES, languageConfig } from '../i18n/languages';

export function LanguageSwitch({ size = 'small' }: { size?: 'small' | 'middle' }) {
  const { t, i18n } = useTranslation('ui');

  return (
    <Segmented
      size={size}
      aria-label={t('language.label')}
      value={languageConfig(i18n.resolvedLanguage).code}
      options={LANGUAGES.map((lang) => ({ value: lang.code, label: lang.label, title: lang.name }))}
      onChange={(code) => void i18n.changeLanguage(code)}
    />
  );
}
