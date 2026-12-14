import { fail, merchantCategoryCatalog } from '@uzcard/mock-kit';
import { findSubcategory } from '@uzcard/ui';
import { HttpResponse } from 'msw';
import type { Material } from '@/features/merchandising/api';
import type { MerchantProfile, ProfileInput } from '@/features/profile/api';
import { branchView, db, merchantRoute, open, secured } from '../core/db';
import type { MerchantRecord } from '../core/seed';
import { pdfResponse } from './documents';

const CATEGORIES = merchantCategoryCatalog();

/** A merchant may pick any subcategory whose acceptance is not closed. */
export function selectableCategory(key: string) {
  const found = findSubcategory(CATEGORIES, key);
  return !!found && found.subcategory.acceptance !== 'forbidden';
}

const MATERIALS: Material[] = [
  { id: 'entranceSticker', format: 'A5' },
  { id: 'cashDeskSticker', format: 'A6' },
  { id: 'termsPlate', format: 'A5' },
  { id: 'leaflet', format: 'A6' },
  { id: 'cashierGuide', format: 'A4' },
];

function profileOf(merchant: MerchantRecord): MerchantProfile {
  return {
    legalName: merchant.legalName,
    tradeName: merchant.tradeName,
    category: merchant.category,
    site: merchant.site,
    email: merchant.email,
    phone: merchant.phone,
    logo: merchant.logo,
    visibleBranches: db.branches
      .filter((b) => b.merchantId === merchant.id)
      .map(branchView)
      .filter((b) => b.publication.state === 'visible')
      .map((b) => ({ shortName: b.shortName, weekdays: b.hours.weekdays })),
  };
}

export const profileHandlers = [
  merchantRoute('get', '/profile', null, ({ merchant }) => HttpResponse.json(profileOf(merchant))),

  merchantRoute('put', '/profile', { permission: 'profile' }, async ({ request, merchant }) => {
    const input = (await request.json()) as ProfileInput;
    if (!input.tradeName?.trim()) return fail(422, 'invalid', 'Trade name required');
    if (!selectableCategory(input.category))
      return fail(422, 'invalid_category', 'Unknown or closed category');
    Object.assign(merchant, {
      tradeName: input.tradeName.trim(),
      category: input.category,
      site: input.site,
      email: input.email,
    });
    return HttpResponse.json(profileOf(merchant));
  }),

  merchantRoute('post', '/profile/logo', { permission: 'profile' }, async ({ request, merchant }) => {
    const file = (await request.formData()).get('file');
    if (!(file instanceof File)) return fail(422, 'invalid', 'File required');
    if (!['image/png', 'image/svg+xml'].includes(file.type) || file.size > 1024 * 1024) {
      return fail(422, 'invalid_file', 'PNG or SVG up to 1 MB');
    }
    merchant.logo = { status: 'review', url: null };
    return HttpResponse.json(merchant.logo);
  }),

  open.get('/merchant-categories', () => HttpResponse.json(CATEGORIES)),

  secured.get('/materials', null, () => HttpResponse.json(MATERIALS)),

  secured.get<{ file: string }>('/materials/:file', null, ({ request, params }) => {
    const lang = new URL(request.url).searchParams.get('lang') ?? 'ru';
    return pdfResponse(`UZCARD ${params.file.replace(/\.pdf$/i, '')} (${lang.toUpperCase()})`);
  }),
];
