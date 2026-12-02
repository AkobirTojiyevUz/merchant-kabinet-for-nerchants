/** Enums and value objects shared by several modules. Wire format = backend contract. */

export type ISODate = string;

export type Channel = 'agent' | 'bank' | 'self' | 'landing';

export type ProductCode = 'uzcard' | 'islamic';

export type OfferDocument = 'platform' | ProductCode;

export type Region = 'tashkent' | 'samarkand' | 'bukhara' | 'fergana' | 'andijan' | 'namangan';

export const REGIONS: readonly Region[] = [
  'tashkent',
  'samarkand',
  'bukhara',
  'fergana',
  'andijan',
  'namangan',
];

export type StaffRole = 'admin' | 'operations' | 'moderator' | 'support';

export interface StaffRef {
  id: string;
  name: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface PageQuery {
  page?: number;
  pageSize?: number;
}
