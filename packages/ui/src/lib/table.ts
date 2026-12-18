import type { TablePaginationConfig, TableProps } from 'antd';
import { HEADER_HEIGHT } from '../theme/createTheme';

/** Page tables keep their header visible under the cabinet header while the page scrolls. */
export const TABLE_STICKY = { offsetHeader: HEADER_HEIGHT } as const satisfies TableProps['sticky'];

/**
 * Client-side paging for lists that grow with the business (terminals, branches, staff):
 * 20 rows a page, and no pager at all while everything fits on one.
 */
export const LIST_PAGINATION = {
  pageSize: 20,
  hideOnSinglePage: true,
  showSizeChanger: false,
} as const satisfies TablePaginationConfig;

/**
 * Minimum width of a page table before it scrolls sideways: fits a portrait tablet (768px)
 * once secondary columns are hidden below `lg` with `responsive: ['lg']`.
 */
export const TABLE_SCROLL = { x: 720 } as const;

/** Lists inside a modal scroll in place instead of paging. */
export const MODAL_TABLE_SCROLL = { y: 320 } as const;
