import { fail } from '@uzcard/mock-kit';
import { HttpResponse } from 'msw';
import type { Category, Material, MerchantProfile, ProfileInput } from '@/features/profile/api';
import { branchView, db, merchantRoute, secured } from '../core/db';
import type { MerchantRecord } from '../core/seed';
import { pdfResponse } from './documents';

const CATEGORIES: Category[] = [
  { id: 'electronics', name: { ru: 'Электроника и техника', uz: 'Elektronika va texnika' } },
  { id: 'clothing', name: { ru: 'Одежда и обувь', uz: 'Kiyim va poyabzal' } },
  { id: 'furniture', name: { ru: 'Мебель', uz: 'Mebel' } },
  { id: 'grocery', name: { ru: 'Продукты', uz: 'Oziq-ovqat' } },
  { id: 'beauty', name: { ru: 'Красота и здоровье', uz: 'Go‘zallik va salomatlik' } },
];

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
    if (!CATEGORIES.some((c) => c.id === input.category)) return fail(422, 'invalid', 'Unknown category');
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

  secured.get('/categories', null, () => HttpResponse.json(CATEGORIES)),

  secured.get('/materials', null, () => HttpResponse.json(MATERIALS)),

  secured.get<{ file: string }>('/materials/:file', null, ({ request, params }) => {
    const lang = new URL(request.url).searchParams.get('lang') ?? 'ru';
    return pdfResponse(`UZCARD ${params.file.replace(/\.pdf$/i, '')} (${lang.toUpperCase()})`);
  }),
];
