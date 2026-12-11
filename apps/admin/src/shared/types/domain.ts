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

export type StaffRole = 'admin' | 'operations' | 'moderator' | 'support' | 'marketing';

export const STAFF_ROLES: readonly StaffRole[] = ['admin', 'operations', 'moderator', 'support', 'marketing'];

/** Logins of employees and agents: Latin letters, digits, dots and hyphens. */
export const LATIN_LOGIN = /^[a-z0-9][a-z0-9.-]{3,31}$/i;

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
