import {
  CATEGORY_ACCEPTANCE,
  CATEGORY_INSTALLMENT,
  CATEGORY_RISKS,
  findSubcategory,
  type MerchantSubcategory,
} from '@uzcard/ui';
import dayjs from 'dayjs';
import { HttpResponse } from 'msw';
import type {
  InnStopEntry,
  LocalizedText,
  MccEntry,
  NewSubcategory,
  NotificationEvent,
  NotificationSettings,
  OfferVersion,
  SubcategoryInput,
} from '@/features/dictionaries/types';
import type { OfferDocument, ProductCode } from '@/shared/types/domain';
import { db, nextId, now, openApproval, writeAudit } from '../db';
import { textField } from '../http';
import { fail, secured } from '../http';
import { say } from '../http';

const DOCUMENT_TITLE: Record<OfferDocument, string> = {
  platform: 'Оферта платформы',
  uzcard: 'Оферта «UzCard BNPL»',
  islamic: 'Оферта «Исламская рассрочка»',
};

const PRODUCT_NAME: Record<ProductCode, string> = {
  uzcard: 'UzCard BNPL',
  islamic: 'Исламская рассрочка',
};

const placeholdersIn = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);

const SLUG = /^[a-z][a-z0-9_]*$/;
const INVALID = { ru: 'Проверьте поля формы', uz: 'Forma maydonlarini tekshiring' };

const usage = (key: string) => db.merchants.filter((m) => m.category === key).length;
const withUsage = (subcategory: MerchantSubcategory) => ({
  ...subcategory,
  merchants: usage(subcategory.key),
  hidden: db.hiddenCategories.includes(subcategory.key),
});

const pendingFor = (match: (payload: (typeof db.approvals)[number]['payload']) => boolean) =>
  db.approvals.some((a) => match(a.payload));

const ALREADY_PENDING = {
  ru: 'Действие уже ждёт подтверждения',
  uz: 'Amal allaqachon tasdiqlashni kutmoqda',
};

function validSubcategory(input: SubcategoryInput) {
  return (
    !!input.name?.ru?.trim() &&
    !!input.name?.uz?.trim() &&
    /^\d{4}$/.test(input.mcc ?? '') &&
    CATEGORY_RISKS.includes(input.risk) &&
    CATEGORY_ACCEPTANCE.includes(input.acceptance) &&
    CATEGORY_INSTALLMENT.includes(input.installment)
  );
}

export const dictionaryHandlers = [
  secured.get<{ document: OfferDocument }>('/offers/:document/versions', 'dictionaries.view', ({ params }) =>
    HttpResponse.json(
      db.offerVersions
        .filter((v) => v.document === params.document)
        .map((v) => ({
          ...v,
          withdrawing: pendingFor((p) => p.kind === 'offer_withdraw' && p.versionId === v.id),
        })),
    ),
  ),

  secured.post<{ id: string }>(
    '/offer-versions/:id/withdraw',
    'offers.publish',
    ({ params, request, user: { actor } }) => {
      const version = db.offerVersions.find((v) => v.id === params.id);
      if (!version) return fail(404, 'not_found', 'Offer version not found');
      if (version.status !== 'signing') {
        return fail(
          409,
          'not_signing',
          say(request, {
            ru: 'Отозвать можно только версию на подписи',
            uz: 'Faqat imzolanayotgan versiyani qaytarib olish mumkin',
          }),
        );
      }
      if (pendingFor((p) => p.kind === 'offer_withdraw' && p.versionId === version.id))
        return fail(409, 'already_pending', say(request, ALREADY_PENDING));

      return HttpResponse.json(
        openApproval(actor, {
          kind: 'offer_withdraw',
          target: `${DOCUMENT_TITLE[version.document]} v${version.version}`,
          reason: 'Ошибка в тексте версии',
          payload: { kind: 'offer_withdraw', versionId: version.id },
        }),
        { status: 202 },
      );
    },
  ),

  secured.post<{ document: OfferDocument }>(
    '/offers/:document/versions',
    'offers.publish',
    async ({ params, request, user: { actor } }) => {
      const form = await request.formData();
      const version = textField(form, 'version');
      const signDays = Number(textField(form, 'signDays'));
      const file = form.get('file');
      const effectiveFrom = dayjs(textField(form, 'effectiveFrom'));

      if (!/^\d+\.\d+$/.test(version) || !signDays || !(file instanceof File) || !effectiveFrom.isValid()) {
        return fail(
          422,
          'validation',
          say(request, { ru: 'Проверьте поля формы', uz: 'Forma maydonlarini tekshiring' }),
        );
      }
      const taken = [
        ...db.offerVersions,
        ...db.approvals.flatMap((a) => (a.payload.kind === 'offer_publish' ? [a.payload.version] : [])),
      ].some((v) => v.document === params.document && v.version === version);
      if (taken) {
        return fail(
          409,
          'version_exists',
          say(request, { ru: 'Такая версия уже есть', uz: 'Bunday versiya allaqachon bor' }),
        );
      }

      const draft: OfferVersion = {
        id: nextId('ov'),
        document: params.document,
        version,
        effectiveFrom: effectiveFrom.toISOString(),
        signDeadline: effectiveFrom.add(signDays, 'day').toISOString(),
        signed: 0,
        unsigned: null,
        status: 'signing',
        fileName: file.name,
      };
      const target = `${DOCUMENT_TITLE[params.document]} v${version}`;
      writeAudit(actor, 'offer_uploaded', target);

      return HttpResponse.json(
        openApproval(actor, {
          kind: 'offer_publish',
          target,
          reason: `Новая версия · срок на подпись ${signDays} дн.`,
          payload: { kind: 'offer_publish', document: params.document, version: draft },
        }),
        { status: 202 },
      );
    },
  ),

  secured.get('/products', 'dictionaries.view', () =>
    HttpResponse.json(
      db.products.map((product) => ({
        ...product,
        pendingApproval: pendingFor(
          (p) => (p.kind === 'product_hide' || p.kind === 'product_show') && p.product === product.code,
        ),
      })),
    ),
  ),

  secured.post<{ code: ProductCode }>(
    '/products/:code/storefront',
    'offers.publish',
    async ({ params, request, user: { actor } }) => {
      const product = db.products.find((p) => p.code === params.code);
      if (!product) return fail(404, 'not_found', 'Product not found');
      const { visible } = (await request.json()) as { visible: boolean };
      if (visible === (product.status === 'published')) {
        return fail(
          409,
          'no_change',
          say(request, { ru: 'Статус уже такой', uz: 'Holat allaqachon shunday' }),
        );
      }
      if (
        pendingFor(
          (p) => (p.kind === 'product_hide' || p.kind === 'product_show') && p.product === product.code,
        )
      )
        return fail(409, 'already_pending', say(request, ALREADY_PENDING));

      const kind = visible ? 'product_show' : 'product_hide';
      return HttpResponse.json(
        openApproval(actor, {
          kind,
          target: PRODUCT_NAME[product.code],
          reason: visible ? 'Условия согласованы' : 'Пересмотр условий',
          payload: { kind, product: product.code },
        }),
        { status: 202 },
      );
    },
  ),

  secured.get('/mcc-stoplist', 'dictionaries.view', () =>
    HttpResponse.json([...db.mcc].sort((a, b) => a.code.localeCompare(b.code))),
  ),

  secured.patch<{ code: string }>(
    '/mcc-stoplist/:code',
    'dictionaries.manage',
    async ({ params, request, user: { actor } }) => {
      const entry = db.mcc.find((m) => m.code === params.code);
      if (!entry) return fail(404, 'not_found', 'MCC not found');
      const { enabled } = (await request.json()) as Pick<MccEntry, 'enabled'>;
      entry.enabled = enabled;
      writeAudit(actor, enabled ? 'mcc_enabled' : 'mcc_disabled', `MCC ${entry.code}`);
      return HttpResponse.json(entry);
    },
  ),

  secured.get('/inn-stoplist', 'dictionaries.view', () =>
    HttpResponse.json(db.innStoplist.toSorted((a, b) => b.addedAt.localeCompare(a.addedAt))),
  ),

  secured.post('/inn-stoplist', 'dictionaries.manage', async ({ request, user: { actor } }) => {
    const body = (await request.json()) as Pick<InnStopEntry, 'inn' | 'reason'>;
    const inn = (body.inn ?? '').replace(/\D/g, '');
    if (inn.length !== 9 || !body.reason?.trim()) {
      return fail(
        422,
        'validation',
        say(request, { ru: 'ИНН — 9 цифр, причина обязательна', uz: 'STIR — 9 ta raqam, sabab majburiy' }),
      );
    }
    if (db.innStoplist.some((e) => e.inn === inn)) {
      return fail(
        409,
        'inn_exists',
        say(request, { ru: 'ИНН уже в стоп-листе', uz: 'STIR allaqachon stop-ro‘yxatda' }),
      );
    }
    const entry: InnStopEntry = { inn, reason: body.reason.trim(), addedAt: now() };
    db.innStoplist.push(entry);
    writeAudit(actor, 'inn_added', `ИНН ${inn}`);
    return HttpResponse.json(entry, { status: 201 });
  }),

  secured.delete<{ inn: string }>(
    '/inn-stoplist/:inn',
    'dictionaries.manage',
    ({ params, user: { actor } }) => {
      if (!db.innStoplist.some((e) => e.inn === params.inn)) return fail(404, 'not_found', 'INN not found');
      db.innStoplist = db.innStoplist.filter((e) => e.inn !== params.inn);
      writeAudit(actor, 'inn_removed', `ИНН ${params.inn}`);
      return new HttpResponse(null, { status: 204 });
    },
  ),

  secured.post('/mcc-stoplist', 'dictionaries.manage', async ({ request, user: { actor } }) => {
    const { code, description } = (await request.json()) as Pick<MccEntry, 'code' | 'description'>;
    if (!/^\d{4}$/.test(code) || !description?.trim()) {
      return fail(
        422,
        'validation',
        say(request, { ru: 'MCC — ровно 4 цифры', uz: 'MCC — aynan 4 ta raqam' }),
      );
    }
    if (db.mcc.some((m) => m.code === code)) {
      return fail(
        409,
        'mcc_exists',
        say(request, { ru: 'MCC уже в стоп-листе', uz: 'MCC allaqachon stop-ro‘yxatda' }),
      );
    }
    const entry: MccEntry = { code, description: description.trim(), addedAt: now(), enabled: true };
    db.mcc.push(entry);
    writeAudit(actor, 'mcc_added', `MCC ${code}`);
    return HttpResponse.json(entry, { status: 201 });
  }),

  secured.delete<{ code: string }>(
    '/mcc-stoplist/:code',
    'dictionaries.manage',
    ({ params, user: { actor } }) => {
      if (!db.mcc.some((m) => m.code === params.code)) return fail(404, 'not_found', 'MCC not found');
      db.mcc = db.mcc.filter((m) => m.code !== params.code);
      writeAudit(actor, 'mcc_removed', `MCC ${params.code}`);
      return new HttpResponse(null, { status: 204 });
    },
  ),

  secured.get('/merchant-categories', 'dictionaries.view', () =>
    HttpResponse.json(
      db.categories.map((group) => ({ ...group, subcategories: group.subcategories.map(withUsage) })),
    ),
  ),

  secured.post('/merchant-categories', 'dictionaries.manage', async ({ request, user: { actor } }) => {
    const { group: groupKey, slug, ...input } = (await request.json()) as NewSubcategory;
    const group = db.categories.find((g) => g.key === groupKey);
    const key = `${groupKey}.${slug}`;
    if (!group || !SLUG.test(slug) || !validSubcategory(input)) {
      return fail(422, 'validation', say(request, INVALID));
    }
    if (findSubcategory(db.categories, key)) {
      return fail(
        409,
        'key_exists',
        say(request, { ru: 'Такой ключ уже есть', uz: 'Bunday kalit allaqachon bor' }),
      );
    }
    const last = Math.max(0, ...group.subcategories.map((s) => Number(s.code.split('.')[1])));
    const subcategory = { ...input, key, code: `${group.code}.${String(last + 1).padStart(2, '0')}` };
    group.subcategories.push(subcategory);
    writeAudit(actor, 'category_added', `${subcategory.code} ${input.name.ru}`);
    return HttpResponse.json(withUsage(subcategory), { status: 201 });
  }),

  secured.put<{ key: string }>(
    '/merchant-categories/:key',
    'dictionaries.manage',
    async ({ params, request, user: { actor } }) => {
      const found = findSubcategory(db.categories, params.key);
      if (!found) return fail(404, 'not_found', 'Subcategory not found');
      const input = (await request.json()) as SubcategoryInput;
      if (!validSubcategory(input)) return fail(422, 'validation', say(request, INVALID));
      Object.assign(found.subcategory, input);
      writeAudit(actor, 'category_updated', `${found.subcategory.code} ${input.name.ru}`);
      return HttpResponse.json(withUsage(found.subcategory));
    },
  ),

  secured.patch<{ key: string }>(
    '/merchant-categories/:key/visibility',
    'dictionaries.manage',
    async ({ params, request, user: { actor } }) => {
      const found = findSubcategory(db.categories, params.key);
      if (!found) return fail(404, 'not_found', 'Subcategory not found');
      const { hidden } = (await request.json()) as { hidden: boolean };
      const visibleLeft = found.group.subcategories.filter(
        (s) => s.key !== params.key && !db.hiddenCategories.includes(s.key),
      ).length;
      if (hidden && visibleLeft === 0) {
        return fail(
          409,
          'last_visible',
          say(request, {
            ru: 'В категории должна остаться хотя бы одна доступная подкатегория',
            uz: 'Kategoriyada kamida bitta ochiq subkategoriya qolishi kerak',
          }),
        );
      }
      db.hiddenCategories = hidden
        ? [...new Set([...db.hiddenCategories, params.key])]
        : db.hiddenCategories.filter((key) => key !== params.key);
      const target = `${found.subcategory.code} ${found.subcategory.name.ru}`;
      writeAudit(actor, hidden ? 'category_hidden' : 'category_shown', target);
      return HttpResponse.json(withUsage(found.subcategory));
    },
  ),

  secured.delete<{ key: string }>(
    '/merchant-categories/:key',
    'dictionaries.manage',
    ({ params, request, user: { actor } }) => {
      const found = findSubcategory(db.categories, params.key);
      if (!found) return fail(404, 'not_found', 'Subcategory not found');
      if (usage(params.key) > 0) {
        return fail(
          409,
          'category_in_use',
          say(request, {
            ru: 'В подкатегории есть мерчанты — удалить нельзя',
            uz: 'Subkategoriyada merchantlar bor — o‘chirib bo‘lmaydi',
          }),
        );
      }
      found.group.subcategories = found.group.subcategories.filter((s) => s.key !== params.key);
      writeAudit(actor, 'category_removed', `${found.subcategory.code} ${found.subcategory.name.ru}`);
      return new HttpResponse(null, { status: 204 });
    },
  ),

  secured.get('/notification-templates', 'dictionaries.view', () => HttpResponse.json(db.templates)),

  secured.put<{ event: NotificationEvent }>(
    '/notification-templates/:event',
    'dictionaries.manage',
    async ({ params, request, user: { actor } }) => {
      const template = db.templates.find((t) => t.event === params.event);
      if (!template) return fail(404, 'not_found', 'Template not found');

      const { text } = (await request.json()) as { text: LocalizedText };
      const unknown = [...placeholdersIn(text.ru), ...placeholdersIn(text.uz)].filter(
        (p) => !template.placeholders.includes(p),
      );
      if (!text.ru.trim() || !text.uz.trim() || unknown.length) {
        return fail(
          422,
          'validation',
          say(request, { ru: 'Недопустимый текст шаблона', uz: 'Shablon matni noto‘g‘ri' }),
        );
      }

      Object.assign(template, { text, updatedAt: now() });
      writeAudit(actor, 'template_updated', params.event);
      return HttpResponse.json(template);
    },
  ),

  secured.patch<{ event: NotificationEvent }>(
    '/notification-templates/:event/settings',
    'dictionaries.manage',
    async ({ params, request, user: { actor } }) => {
      const template = db.templates.find((t) => t.event === params.event);
      if (!template) return fail(404, 'not_found', 'Template not found');
      const { channels = template.channels, enabled = template.enabled } =
        (await request.json()) as NotificationSettings;

      if (template.mandatory && (!enabled || !channels.sms)) {
        return fail(
          409,
          'mandatory',
          say(request, {
            ru: 'Обязательное уведомление нельзя отключить',
            uz: 'Majburiy bildirishnomani o‘chirib bo‘lmaydi',
          }),
        );
      }
      if (!channels.sms && !channels.cabinet) {
        return fail(
          422,
          'no_channel',
          say(request, {
            ru: 'Оставьте хотя бы один канал или выключите уведомление',
            uz: 'Kamida bitta kanal qoldiring yoki bildirishnomani o‘chiring',
          }),
        );
      }
      if (enabled !== template.enabled)
        writeAudit(actor, enabled ? 'notification_enabled' : 'notification_disabled', params.event);
      else writeAudit(actor, 'template_updated', params.event);
      Object.assign(template, { channels, enabled, updatedAt: now() });
      return HttpResponse.json(template);
    },
  ),
];
