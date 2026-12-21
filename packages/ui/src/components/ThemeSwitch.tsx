import { MoonOutlined, SunOutlined } from '@ant-design/icons';
import { Button, Tooltip } from 'antd';
import { useTranslation } from 'react-i18next';
import { useThemeMode } from '../theme/themeMode';

/** Moon in the light theme, sun in the dark one: the button names the mode it switches to. */
export function ThemeSwitch() {
  const { t } = useTranslation('ui');
  const { mode, setMode } = useThemeMode();
  const dark = mode === 'dark';
  const label = t(dark ? 'theme.toLight' : 'theme.toDark');

  return (
    <Tooltip title={label}>
      <Button
        type="text"
        shape="circle"
        aria-label={label}
        aria-pressed={dark}
        icon={dark ? <SunOutlined /> : <MoonOutlined />}
        onClick={() => setMode(dark ? 'light' : 'dark')}
      />
    </Tooltip>
  );
}
