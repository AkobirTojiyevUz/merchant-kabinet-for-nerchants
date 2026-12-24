import { theme, type ThemeConfig } from 'antd';
import type { Brand } from '../tokens/brands';
import { neutralFor, radii, shadowsFor, space, typography, type ThemeMode } from '../tokens/semantic';

/** Height of the cabinet header: sticky table headers stop right under it. */
export const HEADER_HEIGHT = 60;
export const SIDER_WIDTH = 256;
/** The menu narrowed to its icons. */
export const SIDER_COLLAPSED_WIDTH = 72;
/** Below this width the cabinet is used by thumb: see `touch` in `createTheme`. */
export const PHONE_QUERY = '(max-width: 767px)';

/**
 * Phone sizes: 44px controls are comfortable to tap, and 16px fields keep iOS Safari from
 * zooming the page in when one is focused.
 */
const touchControls = { controlHeight: 44, controlHeightSM: 38, controlHeightLG: 48 };
const FIELD_FONT = 16;

/** Maps design tokens onto Ant Design's theme, for the light or the dark mode; `touch` — phone sizes. */
export function createTheme(brand: Brand, mode: ThemeMode, touch = false): ThemeConfig {
  const field = touch ? { inputFontSize: FIELD_FONT } : {};
  const focusRing = `0 0 0 3px ${brand.ring}`;
  const neutral = neutralFor(mode);
  const shadows = shadowsFor(mode);

  return {
    cssVar: { prefix: 'uz' },
    // the dark algorithm derives what is not set below (alert fills, disabled states) from dark seeds
    algorithm: mode === 'dark' ? theme.darkAlgorithm : theme.defaultAlgorithm,
    token: {
      colorBgContainer: neutral.surface,
      colorBgElevated: neutral.surfaceRaised,
      colorTextLightSolid: neutral.onPrimary,
      colorPrimary: brand.primary,
      colorPrimaryHover: brand.primaryHover,
      colorInfo: brand.infoBase,
      colorLink: brand.link,
      colorLinkHover: brand.linkHover,
      colorText: neutral.text,
      colorTextHeading: neutral.text,
      colorTextLabel: neutral.textStrong,
      colorTextSecondary: neutral.textMuted,
      colorTextTertiary: neutral.textSubtle,
      colorTextDescription: neutral.textMuted,
      colorTextPlaceholder: neutral.textSubtle,
      colorIcon: neutral.textMuted,
      colorIconHover: neutral.text,
      colorBorder: neutral.borderStrong,
      colorBorderSecondary: neutral.border,
      colorSplit: neutral.border,
      colorBgLayout: neutral.canvas,
      colorBgContainerDisabled: neutral.surfaceAlt,
      colorFillAlter: neutral.surfaceAlt,
      colorFillTertiary: neutral.surfacePressed,
      colorFillQuaternary: neutral.surfaceAlt,
      colorError: neutral.danger,
      colorSuccess: neutral.success,
      colorWarning: neutral.warning,
      fontFamily: typography.fontFamily,
      fontSize: typography.fontSize,
      fontWeightStrong: 700,
      lineHeight: 1.5,
      borderRadius: radii.sm,
      borderRadiusSM: radii.sm,
      borderRadiusXS: radii.xs,
      borderRadiusLG: radii.md,
      controlHeight: 38,
      controlHeightSM: 30,
      controlHeightLG: 46,
      ...(touch && touchControls),
      boxShadow: shadows.overlay,
      boxShadowSecondary: shadows.overlay,
      boxShadowTertiary: shadows.card,
      motionDurationFast: '0.12s',
      motionDurationMid: '0.18s',
      motionDurationSlow: '0.24s',
    },
    components: {
      Layout: {
        siderBg: neutral.surface,
        headerBg: neutral.surface,
        bodyBg: neutral.canvas,
        headerHeight: HEADER_HEIGHT,
        headerPadding: `0 ${space.xl}px`,
      },
      Menu: {
        itemBg: 'transparent',
        subMenuItemBg: 'transparent',
        itemColor: neutral.textStrong,
        itemHoverColor: neutral.text,
        itemHoverBg: neutral.surfaceAlt,
        itemActiveBg: neutral.surfacePressed,
        itemSelectedBg: brand.nav,
        itemSelectedColor: brand.ink,
        groupTitleColor: neutral.textSubtle,
        groupTitleFontSize: typography.caption,
        itemBorderRadius: radii.sm,
        itemHeight: 40,
        itemMarginInline: space.sm,
        itemMarginBlock: 2,
        itemPaddingInline: space.sm,
        iconSize: 21,
        iconMarginInlineEnd: space.sm,
        activeBarBorderWidth: 0,
      },
      Card: {
        borderRadiusLG: radii.md,
        headerFontSize: typography.sectionTitle,
        headerFontSizeSM: 15,
        headerHeight: 56,
        headerHeightSM: 48,
        bodyPadding: space.lg,
        bodyPaddingSM: space.md,
        headerPadding: space.lg,
        headerPaddingSM: space.md,
        colorBorderSecondary: neutral.borderCard,
      },
      Table: {
        headerBg: brand.primarySoft,
        headerColor: brand.ink,
        headerSortHoverBg: neutral.surfacePressed,
        headerSortActiveBg: neutral.surfacePressed,
        headerFilterHoverBg: neutral.surfacePressed,
        headerSplitColor: 'transparent',
        headerBorderRadius: 0,
        rowHoverBg: neutral.surfaceHover,
        rowSelectedBg: brand.tint,
        rowSelectedHoverBg: brand.tintStrong,
        borderColor: neutral.border,
        cellFontSize: typography.fontSize,
        cellPaddingBlock: 14,
        cellPaddingInline: space.md,
        cellPaddingBlockMD: 12,
        cellPaddingInlineMD: space.sm,
        cellPaddingBlockSM: 8,
        cellPaddingInlineSM: space.sm,
        footerBg: neutral.surface,
      },
      Button: {
        fontWeight: 600,
        primaryShadow: 'none',
        defaultShadow: shadows.button,
        dangerShadow: 'none',
        defaultBorderColor: neutral.borderButton,
        defaultColor: neutral.text,
        defaultHoverBg: neutral.surfaceAlt,
        defaultHoverBorderColor: neutral.borderStrong,
        defaultHoverColor: neutral.text,
        defaultActiveBg: neutral.surfacePressed,
        defaultActiveBorderColor: neutral.borderStrong,
        defaultActiveColor: neutral.text,
        textHoverBg: neutral.surfacePressed,
        paddingInline: space.md,
        paddingInlineSM: space.sm,
        contentFontSizeSM: 13,
      },
      Input: {
        activeShadow: focusRing,
        hoverBorderColor: neutral.textSubtle,
        paddingInline: space.sm,
        ...field,
      },
      InputNumber: { activeShadow: focusRing, hoverBorderColor: neutral.textSubtle, ...field },
      DatePicker: { activeShadow: focusRing, hoverBorderColor: neutral.textSubtle, ...field },
      Select: {
        activeOutlineColor: brand.ring,
        hoverBorderColor: neutral.textSubtle,
        optionSelectedBg: brand.tint,
        optionSelectedColor: brand.ink,
        optionSelectedFontWeight: 600,
        optionActiveBg: neutral.surfaceAlt,
      },
      // a 16px box with the radius of a button would look like a radio
      Checkbox: { colorBorder: neutral.borderStrong, borderRadiusSM: radii.xs },
      Radio: { colorBorder: neutral.borderStrong },
      Form: {
        labelColor: neutral.textStrong,
        labelFontSize: typography.fontSize,
        verticalLabelPadding: '0 0 6px',
        itemMarginBottom: space.lg,
      },
      Tabs: {
        titleFontSize: typography.fontSize,
        itemColor: neutral.text,
        itemHoverColor: neutral.text,
        itemSelectedColor: brand.ink,
        itemActiveColor: brand.ink,
        // tabs are drawn as buttons, see base.css
        horizontalItemGutter: 0,
        horizontalItemPadding: `${touch ? 10 : 7}px ${space.md}px`,
        horizontalMargin: `0 0 ${space.md}px 0`,
      },
      Segmented: {
        trackBg: neutral.canvas,
        trackPadding: 3,
        itemColor: neutral.textMuted,
        itemHoverColor: neutral.text,
        itemHoverBg: neutral.surfaceHover,
        itemSelectedBg: brand.primary,
        itemSelectedColor: neutral.onPrimary,
        borderRadius: radii.sm,
        borderRadiusSM: radii.tag,
        borderRadiusLG: radii.sm,
        borderRadiusXS: radii.tag,
      },
      Tag: { borderRadiusSM: radii.tag, defaultBg: neutral.surfaceAlt, defaultColor: neutral.textStrong },
      Progress: { defaultColor: brand.primary },
      Badge: { textFontSizeSM: 11, indicatorHeightSM: 16 },
      Pagination: {
        itemActiveBg: brand.primary,
        itemActiveColor: neutral.onPrimary,
        itemActiveColorHover: neutral.onPrimary,
        itemBg: 'transparent',
        itemSize: touch ? 40 : 32,
      },
      Tooltip: { borderRadius: radii.sm, colorBgSpotlight: neutral.tooltip },
      Modal: { borderRadiusLG: radii.lg, titleFontSize: 18 },
      Drawer: { footerPaddingBlock: space.md, footerPaddingInline: space.xl },
      Alert: { borderRadiusLG: radii.md, withDescriptionPadding: `${space.md}px ${space.lg}px` },
      Descriptions: {
        labelBg: neutral.surfaceAlt,
        labelColor: neutral.textMuted,
        titleColor: neutral.text,
        itemPaddingBottom: space.sm,
      },
      Statistic: { contentFontSize: 26, titleFontSize: typography.fontSize },
      Empty: { colorTextDescription: neutral.textMuted },
    },
  };
}
