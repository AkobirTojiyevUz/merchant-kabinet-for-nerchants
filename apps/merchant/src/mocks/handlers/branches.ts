import { createStore, fail, includesText, nextId, now, say } from '@uzcard/mock-kit';
import { HttpResponse } from 'msw';
import { normalizeRange } from '@/features/branches/hours';
import type { BranchFilter, BranchInput, ImportReport, TerminalOption } from '@/features/branches/types';
import type { Branch, BranchPhoto, Hours } from '@/shared/types/entities';
import { branchView, db, inScope, merchantRoute, secured, terminalsOf, terminalView } from '../core/db';
import type { MemberRecord } from '../core/seed';

type BranchRecord = (typeof db.branches)[number];
type UnpublishedReason = Extract<Branch['publication'], { state: 'unpublished' }>['reason'];

/** What is still missing before a branch can go to the UZCARD app. */
const NOT_READY: Record<UnpublishedReason, { ru: string; uz: string }> = {
  hidden: { ru: 'филиал скрыт', uz: 'filial yashirilgan' },
  merchant_blocked: { ru: 'мерчант заблокирован', uz: 'merchant bloklangan' },
  no_hours: { ru: 'укажите часы работы', uz: 'ish vaqtini kiriting' },
  no_location: { ru: 'поставьте точку на карте', uz: 'xaritada nuqta qo‘ying' },
  no_active_terminal: {
    ru: 'привяжите терминал, принимающий рассрочку',
    uz: 'muddatli to‘lovni qabul qiladigan terminalni biriktiring',
  },
};

interface ImportRow {
  name: string;
  city: string;
  address: string;
  hours: Hours;
  tids: string[];
}

const local = createStore('uzcard-merchant.mock-branches.v2', () => ({
  imports: [] as (ImportReport & { merchantId: string; valid: ImportRow[] })[],
}));

const BOUNDS = { north: 41.4, south: 41.2, west: 69.13, east: 69.38 };

const hashOf = (text: string) => [...text].reduce((hash, ch) => (hash * 31 + ch.charCodeAt(0)) >>> 0, 0);

/** Stable pseudo-coordinates inside Tashkent for any address (stands in for the 2GIS geocoder). */
function geocode(address: string) {
  const known = db.branches.find((b) => b.location && includesText(b.address, address));
  if (known?.location) return known.location;
  const hash = hashOf(address);
  const lat = BOUNDS.south + ((hash % 1000) / 1000) * (BOUNDS.north - BOUNDS.south);
  const lng = BOUNDS.west + (((hash >>> 10) % 1000) / 1000) * (BOUNDS.east - BOUNDS.west);
  return { lat: Math.round(lat * 1e5) / 1e5, lng: Math.round(lng * 1e5) / 1e5 };
}

const STREETS = [
  'ул. Навои',
  'ул. Бунёдкор',
  'пр. Амира Темура',
  'ул. Шота Руставели',
  'ул. Мукими',
  'ул. Фархадская',
  'ул. Катартал',
  'ул. Мирабад',
];

/** Address of the nearest known building, otherwise a stable street for the point (2GIS stand-in). */
function reverseGeocode(lat: number, lng: number) {
  const near = db.branches.find(
    (b) => b.location && Math.abs(b.location.lat - lat) < 0.002 && Math.abs(b.location.lng - lng) < 0.002,
  );
  if (near) return near.address;
  const hash = hashOf(`${lat.toFixed(3)}:${lng.toFixed(3)}`);
  return `${STREETS[hash % STREETS.length]}, ${(hash % 140) + 1}`;
}

const visibleTo = (member: MemberRecord, b: BranchRecord) =>
  b.merchantId === member.merchantId && inScope(member, b.id);

function bindTerminals(merchantId: string, branchId: string, tids: string[], actor: string) {
  for (const t of terminalsOf(merchantId)) {
    if (!tids.includes(t.tid) || t.branchId === branchId) continue;
    t.branchId = branchId;
    t.history.unshift({ at: now(), text: `branch:${branchId}`, actor });
  }
}

function createBranch(merchantId: string, input: Omit<BranchInput, 'terminalIds'>): BranchRecord {
  const record: BranchRecord = {
    merchantId,
    id: nextId('b'),
    name: input.name.trim(),
    shortName: input.address.trim(),
    city: input.city,
    district: input.district,
    address: input.address.trim(),
    phone: input.phone,
    description: input.description,
    hours: input.hours,
    location: input.location,
    photos: [],
    archived: false,
    hidden: false,
  };
  db.branches.push(record);
  return record;
}

const invalidInput = (input: BranchInput) => !input.name?.trim() || !input.address?.trim() || !input.location;

const TEMPLATE = [
  'name;city;address;weekdays;saturday;sunday;tids',
  'Пример Савдо — Чиланзар;Ташкент;ул. Бунёдкор, 5;10:00-21:00;10:00-21:00;off;10000101 10000102',
].join('\n');

function parseCsv(request: Request, merchantId: string, text: string) {
  const own = terminalsOf(merchantId);
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const valid: ImportRow[] = [];
  const errors: ImportReport['errors'] = [];
  let created = 0;
  let updated = 0;

  lines.slice(1).forEach((line, index) => {
    const [
      name = '',
      city = 'Ташкент',
      address = '',
      weekdays = '',
      saturday = '',
      sunday = '',
      tidList = '',
    ] = line.split(';').map((c) => c.trim());
    const row = index + 2;
    const tids = tidList.split(/[\s,]+/).filter(Boolean);
    const existing = db.branches.find(
      (b) => b.merchantId === merchantId && b.name === name && b.address === address,
    );

    const unknown = tids.find((tid) => !own.some((t) => t.tid === tid));
    const taken = tids.find((tid) => {
      const t = own.find((x) => x.tid === tid);
      return t?.branchId && t.branchId !== existing?.id;
    });
    const message =
      !name || !address
        ? say(request, { ru: 'Не указаны название или адрес', uz: 'Nomi yoki manzil ko‘rsatilmagan' })
        : !weekdays
          ? say(request, { ru: 'Не указаны часы работы', uz: 'Ish vaqti ko‘rsatilmagan' })
          : unknown
            ? say(request, {
                ru: `Терминал ${unknown} не найден у вашего ИНН`,
                uz: `${unknown} terminali STIRingizda topilmadi`,
              })
            : taken
              ? say(request, {
                  ru: `Терминал ${taken} уже привязан к другому филиалу`,
                  uz: `${taken} terminali boshqa filialga biriktirilgan`,
                })
              : null;

    if (message) return errors.push({ row, branch: name || '—', message });
    if (existing) updated++;
    else created++;
    valid.push({
      name,
      city,
      address,
      tids,
      hours: {
        weekdays: normalizeRange(weekdays),
        saturday: normalizeRange(saturday),
        sunday: normalizeRange(sunday),
      },
    });
  });

  return { rows: Math.max(0, lines.length - 1), created, updated, errors, valid };
}

export const branchesHandlers = [
  merchantRoute(
    'get',
    '/branches/import/template',
    { permission: 'branches' },
    () => new HttpResponse(TEMPLATE, { headers: { 'Content-Type': 'text/csv; charset=utf-8' } }),
  ),

  merchantRoute('get', '/branches', { permission: 'branches' }, ({ request, member }) => {
    const url = new URL(request.url);
    const q = url.searchParams.get('q') ?? '';
    const filter = (url.searchParams.get('filter') ?? 'all') as BranchFilter;
    const all = db.branches.filter((b) => visibleTo(member, b)).map(branchView);
    const matches: Record<BranchFilter, (b: Branch) => boolean> = {
      all: (b) => !b.archived,
      visible: (b) => b.publication.state === 'visible',
      unpublished: (b) => b.publication.state === 'unpublished',
      archived: (b) => b.archived,
    };
    const counts = Object.fromEntries(
      (Object.keys(matches) as BranchFilter[]).map((key) => [key, all.filter(matches[key]).length]),
    ) as Record<BranchFilter, number>;
    const items = all.filter(matches[filter]).filter((b) => !q || includesText(`${b.name} ${b.address}`, q));
    return HttpResponse.json({ items, counts });
  }),

  merchantRoute<{ id: string }>('get', '/branches/:id', { permission: 'branches' }, ({ params, member }) => {
    const branch = db.branches.find((b) => b.id === params.id && visibleTo(member, b));
    return branch ? HttpResponse.json(branchView(branch)) : fail(404, 'not_found', 'Branch not found');
  }),

  merchantRoute('post', '/branches', { permission: 'branches' }, async ({ request, merchant, user }) => {
    const input = (await request.json()) as BranchInput;
    if (invalidInput(input))
      return fail(
        422,
        'invalid',
        say(request, { ru: 'Заполните обязательные поля', uz: 'Majburiy maydonlarni to‘ldiring' }),
      );
    const branch = createBranch(merchant.id, input);
    bindTerminals(merchant.id, branch.id, input.terminalIds, user.shortName);
    return HttpResponse.json(branchView(branch), { status: 201 });
  }),

  merchantRoute<{ id: string }>(
    'put',
    '/branches/:id',
    { permission: 'branches' },
    async ({ request, params, member, user }) => {
      const branch = db.branches.find((b) => b.id === params.id && visibleTo(member, b));
      if (!branch) return fail(404, 'not_found', 'Branch not found');
      const input = (await request.json()) as BranchInput;
      if (invalidInput(input))
        return fail(
          422,
          'invalid',
          say(request, { ru: 'Заполните обязательные поля', uz: 'Majburiy maydonlarni to‘ldiring' }),
        );
      Object.assign(branch, {
        name: input.name.trim(),
        city: input.city,
        district: input.district,
        address: input.address.trim(),
        phone: input.phone,
        description: input.description,
        hours: input.hours,
        location: input.location,
      });
      bindTerminals(branch.merchantId, branch.id, input.terminalIds, user.shortName);
      return HttpResponse.json(branchView(branch));
    },
  ),

  merchantRoute<{ id: string }>(
    'post',
    '/branches/:id/archive',
    { permission: 'branches' },
    async ({ request, params, member, user }) => {
      const branch = db.branches.find((b) => b.id === params.id && visibleTo(member, b));
      if (!branch) return fail(404, 'not_found', 'Branch not found');
      const { moveTerminalsTo } = (await request.json()) as { moveTerminalsTo: string | null };
      const bound = terminalsOf(branch.merchantId).filter((t) => t.branchId === branch.id);
      const target = db.branches.find(
        (b) => b.id === moveTerminalsTo && b.merchantId === branch.merchantId && !b.archived,
      );
      if (bound.length && !target) {
        return fail(
          409,
          'terminals_bound',
          say(request, {
            ru: 'Сначала перенесите терминалы в другой филиал',
            uz: 'Avval terminallarni boshqa filialga o‘tkazing',
          }),
        );
      }
      if (target)
        bindTerminals(
          branch.merchantId,
          target.id,
          bound.map((t) => t.tid),
          user.shortName,
        );
      branch.archived = true;
      return HttpResponse.json(branchView(branch));
    },
  ),

  merchantRoute<{ id: string }>(
    'post',
    '/branches/:id/restore',
    { permission: 'branches' },
    ({ params, member }) => {
      const branch = db.branches.find((b) => b.id === params.id && visibleTo(member, b));
      if (!branch) return fail(404, 'not_found', 'Branch not found');
      branch.archived = false;
      return HttpResponse.json(branchView(branch));
    },
  ),

  /** Publishing lifts the merchant's own hiding; the branch shows once the rest is ready too. */
  merchantRoute<{ id: string }>(
    'post',
    '/branches/:id/publish',
    { permission: 'branches' },
    ({ request, params, member }) => {
      const branch = db.branches.find((b) => b.id === params.id && visibleTo(member, b));
      if (!branch || branch.archived) return fail(404, 'not_found', 'Branch not found');
      branch.hidden = false;
      const view = branchView(branch);
      if (view.publication.state === 'unpublished') {
        const missing = NOT_READY[view.publication.reason];
        return fail(
          409,
          'not_ready',
          say(request, {
            ru: `Пока нельзя опубликовать: ${missing.ru}`,
            uz: `Hozircha e’lon qilib bo‘lmaydi: ${missing.uz}`,
          }),
        );
      }
      return HttpResponse.json(view);
    },
  ),

  merchantRoute<{ id: string }>(
    'post',
    '/branches/:id/unpublish',
    { permission: 'branches' },
    ({ params, member }) => {
      const branch = db.branches.find((b) => b.id === params.id && visibleTo(member, b));
      if (!branch || branch.archived) return fail(404, 'not_found', 'Branch not found');
      branch.hidden = true;
      return HttpResponse.json(branchView(branch));
    },
  ),

  merchantRoute<{ id: string }>(
    'post',
    '/branches/:id/photos',
    { permission: 'branches' },
    async ({ request, params, member }) => {
      const branch = db.branches.find((b) => b.id === params.id && visibleTo(member, b));
      if (!branch) return fail(404, 'not_found', 'Branch not found');
      const files = (await request.formData()).getAll('files').filter((f): f is File => f instanceof File);
      if (branch.photos.length + files.length > 10) {
        return fail(
          422,
          'too_many',
          say(request, {
            ru: 'Не больше 10 фото на филиал',
            uz: 'Filialga 10 tadan ortiq rasm yuklab bo‘lmaydi',
          }),
        );
      }
      const added: BranchPhoto[] = files.map((f) => ({
        id: nextId('p'),
        url: null,
        label: f.name,
        status: 'review',
      }));
      branch.photos.push(...added);
      return HttpResponse.json(branch.photos);
    },
  ),

  merchantRoute<{ id: string; photoId: string }>(
    'delete',
    '/branches/:id/photos/:photoId',
    { permission: 'branches' },
    ({ params, member }) => {
      const branch = db.branches.find((b) => b.id === params.id && visibleTo(member, b));
      if (!branch) return fail(404, 'not_found', 'Branch not found');
      branch.photos = branch.photos.filter((p) => p.id !== params.photoId);
      return HttpResponse.json(branch.photos);
    },
  ),

  merchantRoute<{ id: string }>(
    'put',
    '/branches/:id/photos/order',
    { permission: 'branches' },
    async ({ request, params, member }) => {
      const branch = db.branches.find((b) => b.id === params.id && visibleTo(member, b));
      if (!branch) return fail(404, 'not_found', 'Branch not found');
      const { ids } = (await request.json()) as { ids: string[] };
      branch.photos = ids
        .map((id) => branch.photos.find((p) => p.id === id))
        .filter((p): p is BranchPhoto => !!p);
      return HttpResponse.json(branch.photos);
    },
  ),

  merchantRoute('get', '/branch-terminals', { permission: 'branches' }, ({ merchant }) => {
    const options: TerminalOption[] = terminalsOf(merchant.id).map((stored) => {
      const t = terminalView(stored);
      return {
        tid: t.tid,
        model: t.model,
        address: t.address,
        branchId: t.branchId,
        branchName: db.branches.find((b) => b.id === t.branchId)?.name ?? null,
        uzcard: t.products.uzcard?.status ?? null,
      };
    });
    return HttpResponse.json(options);
  }),

  secured.get('/geo/reverse', null, ({ request }) => {
    const params = new URL(request.url).searchParams;
    const lat = Number(params.get('lat'));
    const lng = Number(params.get('lng'));
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || !params.get('lat') || !params.get('lng'))
      return fail(422, 'invalid', 'lat and lng are required');
    return HttpResponse.json({ address: reverseGeocode(lat, lng) });
  }),

  merchantRoute('post', '/branches/import', { permission: 'branches' }, async ({ request, merchant }) => {
    const file = (await request.formData()).get('file');
    if (!(file instanceof File)) return fail(422, 'invalid', 'File required');
    if (!file.name.toLowerCase().endsWith('.csv')) {
      return fail(
        422,
        'unsupported',
        say(request, {
          ru: 'Тестовый сервер читает только CSV — скачайте шаблон и сохраните файл в CSV',
          uz: 'Test serveri faqat CSV o‘qiydi — shablonni yuklab, faylni CSV formatida saqlang',
        }),
      );
    }
    const parsed = parseCsv(request, merchant.id, await file.text());
    const report = {
      id: nextId('imp'),
      merchantId: merchant.id,
      fileName: file.name,
      uploadedAt: now(),
      ...parsed,
    };
    local.data.imports.push(report);
    local.persist();
    const { valid: _valid, merchantId: _m, ...publicReport } = report;
    return HttpResponse.json(publicReport);
  }),

  merchantRoute<{ id: string }>(
    'post',
    '/branch-imports/:id/apply',
    { permission: 'branches' },
    ({ params, merchant, user }) => {
      const report = local.data.imports.find((r) => r.id === params.id && r.merchantId === merchant.id);
      if (!report) return fail(404, 'not_found', 'Import not found');
      for (const row of report.valid) {
        const existing = db.branches.find(
          (b) => b.merchantId === merchant.id && b.name === row.name && b.address === row.address,
        );
        const branch =
          existing ??
          createBranch(merchant.id, {
            name: row.name,
            city: row.city,
            district: null,
            address: row.address,
            phone: null,
            description: null,
            hours: row.hours,
            location: geocode(row.address),
          });
        branch.hours = row.hours;
        bindTerminals(merchant.id, branch.id, row.tids, user.shortName);
      }
      local.data.imports = local.data.imports.filter((r) => r.id !== report.id);
      local.persist();
      return HttpResponse.json({ applied: report.valid.length, skipped: report.errors.length });
    },
  ),
];
