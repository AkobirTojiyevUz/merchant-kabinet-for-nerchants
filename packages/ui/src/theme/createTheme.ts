import type { ThemeConfig } from 'antd';
import type { Brand } from '../tokens/brands';
import { neutral, radii, typography } from '../tokens/semantic';

/** Maps design tokens onto Ant Design's theme. */
export function createTheme(brand: Brand): ThemeConfig {
  return {
    cssVar: { prefix: 'uz' },
    token: {
      colorPrimary: brand.primary,
      colorLink: brand.link,
      colorLinkHover: brand.linkHover,
      colorText: neutral.text,
      colorTextSecondary: neutral.textMuted,
      colorBorder: neutral.borderStrong,
      colorBorderSecondary: neutral.border,
      colorBgLayout: neutral.canvas,
      colorError: neutral.danger,
      colorSuccess: neutral.success,
      colorWarning: neutral.warning,
      fontFamily: typography.fontFamily,
      fontSize: typography.fontSize,
      borderRadius: radii.sm,
      borderRadiusLG: radii.lg,
      controlHeight: 40,
      controlHeightSM: 32,
      boxShadowSecondary: '0 12px 32px rgba(11, 26, 51, 0.14)',
    },
    components: {
      Layout: {
        siderBg: brand.chrome,
        headerBg: neutral.surface,
        bodyBg: neutral.canvas,
        headerPadding: '0 24px',
      },
      Menu: {
        darkItemBg: brand.chrome,
        darkSubMenuItemBg: brand.chrome,
        darkItemColor: brand.chromeText,
        darkItemHoverBg: 'rgba(255, 255, 255, 0.08)',
        darkItemHoverColor: neutral.surface,
        darkItemSelectedBg: brand.primary,
        darkGroupTitleColor: brand.chromeMuted,
        itemBorderRadius: radii.sm,
        itemHeight: 40,
        itemMarginInline: 10,
      },
      Table: {
        headerBg: neutral.surfaceAlt,
        headerColor: neutral.textMuted,
        headerSplitColor: 'transparent',
        cellPaddingBlock: 12,
      },
      Button: { fontWeight: 600, primaryShadow: 'none', defaultShadow: 'none', dangerShadow: 'none' },
      Card: { headerFontSize: 15 },
      Tabs: { titleFontSize: 14, horizontalItemPadding: '10px 14px' },
      Segmented: { itemSelectedBg: brand.inverse, itemSelectedColor: neutral.surface },
      Statistic: { contentFontSize: 28 },
    },
  };
}
