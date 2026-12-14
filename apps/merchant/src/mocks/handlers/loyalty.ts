import { createStore, fail, noContent, say } from '@uzcard/mock-kit';
import dayjs from 'dayjs';
import { HttpResponse } from 'msw';
import type { Promo, PromoFilter, PromoState } from '@/features/loyalty/types';
import type { ProductCode } from '@/shared/types/domain';
import { merchantRoute, terminalsOf, terminalView } from '../core/db';

type Text = { ru: string; uz: string };

interface PromoSeed {
  id: string;
  title: Text;
  hook: Text;
  description: Text;
  product: ProductCode;
  ratePercent: number | null;
  /** Days from today: the promo runs from `start` to `end`. */
  start: number;
  end: number;
  sales?: { count: number; turnover: number };
}

const PROMOS: PromoSeed[] = [
  {
    id: 'qr18',
    title: { ru: 'Акция «18 месяцев по QR»', uz: '«QR orqali 18 oy» aksiyasi' },
    hook: { ru: '18 месяцев без переплаты', uz: '18 oy ortiqcha to‘lovsiz' },
    description: {
      ru: 'Покупатель, оплативший по QR в приложении UZCARD, может выбрать срок 18 месяцев. Деньги вы получаете как обычно — на следующий день.',
      uz: 'UZCARD ilovasida QR orqali to‘lagan xaridor 18 oylik muddatni tanlashi mumkin. Pulni odatdagidek ertasi kuni olasiz.',
    },
    product: 'uzcard',
    ratePercent: 4,
    start: -20,
    end: 10,
    sales: { count: 37, turnover: 214_600_000 },
  },
  {
    id: 'newyear',
    title: { ru: 'Новогодняя рассрочка', uz: 'Yangi yil muddatli to‘lovi' },
    hook: { ru: 'Ставка 3% вместо 6%', uz: '6% o‘rniga 3% stavka' },
    description: {
      ru: 'На праздники ставка для мерчанта снижена вдвое. Точки-участники отмечены в приложении значком «Акция».',
      uz: 'Bayram kunlarida merchant stavkasi ikki baravar kamaytirilgan. Ishtirokchi nuqtalar ilovada «Aksiya» belgisi bilan belgilanadi.',
    },
    product: 'uzcard',
    ratePercent: 3,
    start: 6,
    end: 27,
  },
  {
    id: 'islamic12',
    title: { ru: 'Исламская рассрочка на 12 месяцев', uz: '12 oylik islomiy muddatli to‘lov' },
    hook: { ru: '12 месяцев без процентов', uz: '12 oy foizsiz' },
    description: {
      ru: 'Покупатель берёт технику на 12 месяцев без процентов по карте исламского продукта. Срок выбирает кассир на терминале.',
      uz: 'Xaridor texnikani islomiy mahsulot kartasi bilan 12 oyga foizsiz oladi. Muddatni kassir terminalda tanlaydi.',
    },
    product: 'islamic',
    ratePercent: null,
    start: -3,
    end: 60,
  },
  {
    id: 'autumn',
    title: { ru: 'Осенняя распродажа', uz: 'Kuzgi chegirmalar' },
    hook: { ru: 'Кешбэк покупателю 5%', uz: 'Xaridorga 5% keshbek' },
    description: {
      ru: 'UZCARD возвращал покупателям 5% от покупки в рассрочку у мерчантов-участников.',
      uz: 'UZCARD ishtirokchi merchantlardagi muddatli xaridning 5% ini xaridorlarga qaytardi.',
    },
    product: 'uzcard',
    ratePercent: null,
    start: -75,
    end: -45,
    sales: { count: 52, turnover: 168_300_000 },
  },
];

/** Promos each entity takes part in; a new entity starts in the running QR promo and the finished one. */
const store = createStore('uzcard-merchant.mock-loyalty.v1', (): { joined: Record<string, string[]> } => ({
  joined: {},
}));
const joinedBy = (merchantId: string) => (store.data.joined[merchantId] ??= ['qr18', 'autumn']);

const stateOf = (p: PromoSeed): PromoState =>
  p.end < 0 ? 'finished' : p.start > 0 ? 'scheduled' : 'available';

function promoView(request: Request, merchantId: string, p: PromoSeed): Promo {
  const joined = joinedBy(merchantId).includes(p.id);
  const terminals = terminalsOf(merchantId)
    .map(terminalView)
    .filter((t) => t.products[p.product]?.status === 'active').length;
  return {
    id: p.id,
    title: say(request, p.title),
    hook: say(request, p.hook),
    description: say(request, p.description),
    product: p.product,
    ratePercent: p.ratePercent,
    startsAt: dayjs().add(p.start, 'day').startOf('day').toISOString(),
    endsAt: dayjs().add(p.end, 'day').endOf('day').toISOString(),
    state: stateOf(p),
    joined,
    terminals: joined ? terminals : 0,
    sales: joined && p.sales ? p.sales : null,
  };
}

export const loyaltyHandlers = [
  merchantRoute('get', '/promos', null, ({ request, merchant }) => {
    const items = PROMOS.map((p) => promoView(request, merchant.id, p));
    const count = (keep: (p: Promo) => boolean) => items.filter(keep).length;
    const counts: Record<PromoFilter, number> = {
      all: items.length,
      available: count((p) => p.state !== 'finished' && !p.joined),
      active: count((p) => p.joined && p.state !== 'finished'),
      finished: count((p) => p.state === 'finished'),
    };
    return HttpResponse.json({ items, counts });
  }),

  merchantRoute<{ id: string }>('post', '/promos/:id/join', { ownerOnly: true }, ({ params, merchant }) => {
    const promo = PROMOS.find((p) => p.id === params.id);
    if (!promo || stateOf(promo) === 'finished') return fail(404, 'not_found', 'Promo not found');
    const joined = joinedBy(merchant.id);
    if (!joined.includes(promo.id)) joined.push(promo.id);
    store.persist();
    return noContent();
  }),

  merchantRoute<{ id: string }>('post', '/promos/:id/leave', { ownerOnly: true }, ({ params, merchant }) => {
    store.data.joined[merchant.id] = joinedBy(merchant.id).filter((id) => id !== params.id);
    store.persist();
    return noContent();
  }),
];
