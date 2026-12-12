# UZCARD Merchant platform

Monorepo: merchant kabineti (ro‘yxatdan o‘tish va kirish bilan) va Uzcard admin paneli. Ikkala ilova bitta dizayn tizimi, til boshqaruvi va API qatlamidan foydalanadi.

```
apps/
  merchant/      merchant ilovasi: lending, ERI orqali ro‘yxatdan o‘tish, kirish, kabinet   → http://localhost:5174
  admin/         Uzcard admin paneli                                                      → http://localhost:5173
packages/
  ui/            @uzcard/ui — design tokens, tema, i18n, API klient, umumiy komponentlar
  mock-kit/      @uzcard/mock-kit — mock backend yordamchilari (faqat dev)
vite.shared.ts   ikkala ilova uchun umumiy Vite sozlamasi
env.d.ts         VITE_* o‘zgaruvchilar turlari
```

## Ishga tushirish

```bash
npm install
npm run dev:merchant     # merchant ilovasi
npm run dev:admin        # admin panel
```

| Buyruq              | Vazifasi                                        |
| ------------------- | ----------------------------------------------- |
| `npm run build`     | barcha ilovalarni type-check + production build |
| `npm run typecheck` | faqat TypeScript                                |
| `npm run lint`      | ESLint (eskirgan API ishlatilsa ham xato)       |
| `npm run format`    | Prettier                                        |

Node.js 22+. Kutubxona versiyalari aniq belgilangan (pinned). TypeScript 6.0 da: `typescript-eslint` hozircha 7.x ni qo‘llab-quvvatlamaydi.

|                         | Versiya |
| ----------------------- | ------- |
| React                   | 19.3    |
| Ant Design              | 6.7     |
| React Router            | 8.5     |
| TanStack Query          | 5.108   |
| i18next / react-i18next | 27 / 18 |
| Axios                   | 1.21    |
| MSW                     | 3.0     |
| Vite                    | 8.4     |

## Ranglar va dizayn (design tokens)

Hech bir komponentda rang qattiq yozilmaydi. Hammasi `packages/ui/src/tokens/` dan keladi:

| Fayl          | Nima                                                                            |
| ------------- | ------------------------------------------------------------------------------- |
| `palette.ts`  | prototipdagi xom ranglar (ko‘k, navy, binafsha, kulrang, status ranglari)       |
| `semantic.ts` | vazifaviy rollar: matn, fon, chegara, status “pill” ranglari, radiuslar, shrift |
| `brands.ts`   | ilova brendlari: `merchant` (ko‘k #1652F0, navy sidebar) va `admin` (binafsha)  |

Tokenlar ikki joyga tarqaladi:

1. **Ant Design tema** — `theme/createTheme.ts` (tugmalar, jadval, menyu, inputlar).
2. **CSS o‘zgaruvchilar** — `theme/cssVariables.ts` `:root` ga yozadi: `--brand-primary`, `--brand-chrome`, `--color-text-muted`, `--tone-success-bg`, `--radius-lg` va h.k. CSS modullar faqat shulardan foydalanadi.

Rangni o‘zgartirish: `brands.ts` dagi qiymatni almashtiring — ilovaning hamma joyi (antd komponentlari ham, o‘zimizning CSS ham) yangilanadi. Yangi brend qo‘shish: `brands` ga yangi obyekt va ilovada `<AppProviders brand={brands.yangi}>`.

Statuslar: har bir ilova `shared/ui/StatusBadge.ts` da “qaysi status qaysi tonda” xaritasini bir marta e’lon qiladi; matn `common:status.*` dan olinadi.

## Tillar (i18n)

- Ro‘yxat bitta joyda: `packages/ui/src/i18n/languages.ts` (`ru`, `uz`). Har bir til uchun antd va dayjs lokali, `Intl` formati shu yerda.
- Matnlar har bir ilovada `src/locales/{ru,uz}/*.json`, har bir feature o‘z namespace’ida. Umumiy tugma/xabar matnlari `packages/ui/src/locales/*/ui.json` (`ui:` namespace).
- Kalitlar TypeScript bilan tekshiriladi: mavjud bo‘lmagan kalit — kompilyatsiya xatosi.
- Yangi til qo‘shish (masalan, o‘zbek kirill): `LANGUAGES` ga yozuv + har bir ilovada `locales/<kod>/` papkasi.
- Til tanlovi `localStorage` da saqlanadi, backendga `Accept-Language` sarlavhasi bilan boradi.

## Arxitektura (feature-based)

Har bir ilova bir xil tuzilmada:

```
src/
  app/          provayderlar, router, bo‘limlar ro‘yxati (menyu + marshrut + ruxsat bitta joyda)
  layout/       ilova karkasi, guard’lar
  features/<x>/ bo‘lim: sahifalar, komponentlar, api.ts (so‘rovlar + query key’lar), types.ts, routes.ts
  shared/       ilova ichidagi umumiy narsalar: http, sessiya va ruxsatlar, domen turlari
  locales/      tarjimalar
  mocks/        backend tayyor bo‘lguncha MSW mock: seed, holat, handlerlar
```

Merchant ilovasida qo‘shimcha:

- `shared/session` — foydalanuvchi, yuridik shaxslar (bir foydalanuvchi bir nechta STIR’da turli rolda), tanlangan shaxs, ruxsatlar (`access.ts`). Har bir kabinet so‘rovi `/merchants/{id}/…` ko‘rinishida tanlangan shaxsga bog‘langan.
- `shared/eds` — E-IMZO (ERI) imzosi. Default — haqiqiy E-IMZO adapteri (`eimzo/`, CAPIWS WebSocket), mock rejimida simulyator (`registerEdsClient`). Har qanday imzolanadigan amal `useSignature().sign({ items, purpose })` orqali; parolni sayt emas, E-IMZO o‘zi so‘raydi. To‘liq integratsiya, backend kontrakti va E-IMZO-SERVER sozlamasi: [docs/e-imzo.md](docs/e-imzo.md).

## Mock API → real backend

So‘rovlar `VITE_API_URL` ga ketadi. Backend tayyor bo‘lmaguncha MSW javob beradi.

```bash
# apps/<ilova>/.env.local
VITE_API_MOCK=false
VITE_API_PROXY=http://localhost:8080
```

Mock handlerlar (`apps/*/src/mocks/handlers/*.ts`) backend uchun shartnoma: URL, metod, so‘rov/javob tuzilmasi, xato kodlari (`{ code, message, details }`). Mock holati brauzer sessiyasida saqlanadi (yangi tab — boshlang‘ich holat).

## Demo akkauntlar (faqat mock rejimi)

**Admin** — parol hamma uchun `Komron` (`apps/admin/src/mocks/seed.ts` → `DEMO_PASSWORD`)

| Login                    | Rol                                                           |
| ------------------------ | ------------------------------------------------------------- |
| `Komron`                 | Administrator                                                 |
| `n.saidova`, `t.rasulov` | Operatsiyalar (ikkinchi xodim tasdig‘ini sinash uchun ikkita) |
| `d.mirzaev`              | Moderator                                                     |
| `o.kim`                  | Qo‘llab-quvvatlash                                            |

**Merchant** — parol hamma uchun `Komron` (`apps/merchant/src/mocks/core/seed.ts` → `DEMO_PASSWORD`), SMS kodi — istalgan 6 raqam. ERI: parol so‘ralmaydi (haqiqiy E-IMZO o‘z oynasida so‘raydi); «Войти с ключом ЭЦП» → «Каримов Алишер Бахромович» kaliti `komron` sifatida kiradi.

| Login / telefon                  | Kim                                                                                                                                                                    |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Komron` / +998 90 123 45 67     | 3 ta yuridik shaxs: «Пример Савдо» (egasi, oferta muddati), «Пример Логистик» (egasi, birinchi kirish — filial yo‘q), «Karimov Trade» (buxgalter, merchant bloklangan) |
| `d.yusupova` / +998 93 555 12 34 | buxgalter, 2FA yoqilgan (SMS kodi)                                                                                                                                     |
| `s.rakhimov`                     | kassir, bitta filial                                                                                                                                                   |
| `m.norova`                       | «Старший кассир» (maxsus rol), ikki filial                                                                                                                             |

## Qoidalar

- Mahsulot nomi: «Исламская рассрочка» / «Islomiy muddatli to‘lov» (`ProductCode = 'islamic'`). «Акции» bo‘limi yo‘q.
- Faqat egasi ERI bilan imzolaydi; admin panelda xavfli amallar ikkinchi xodim tasdig‘idan o‘tadi.
- Ruxsatlar UI’da yashirish uchun; yakuniy tekshiruv backendda.
