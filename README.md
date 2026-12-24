# UZCARD Merchant — merchant kabineti

Merchantlar uchun kabinet: lending, ERI (E-IMZO) orqali ro‘yxatdan o‘tish, kirish va kabinet. Uzcard admin paneli alohida loyihada: `merchant kabinet for uzcard`.

```
apps/
  merchant/      merchant ilovasi                                       → http://localhost:5174
packages/
  ui/            @uzcard/ui — design tokens, tema, i18n, API klient, umumiy komponentlar
docs/            integratsiya hujjatlari (E-IMZO)
vite.shared.ts   umumiy Vite sozlamasi
env.d.ts         VITE_* o‘zgaruvchilar turlari
```

## Ishga tushirish

```bash
npm install
npm run dev
```

| Buyruq              | Vazifasi                                  |
| ------------------- | ----------------------------------------- |
| `npm run dev`       | merchant kabineti, http://localhost:5174  |
| `npm run build`     | type-check + production build             |
| `npm run typecheck` | faqat TypeScript                          |
| `npm run lint`      | ESLint (eskirgan API ishlatilsa ham xato) |
| `npm run format`    | Prettier                                  |

Node.js 22+. Kutubxona versiyalari aniq belgilangan (pinned). TypeScript 6.0 da: `typescript-eslint` hozircha 7.x ni qo‘llab-quvvatlamaydi.

|                         | Versiya |
| ----------------------- | ------- |
| React                   | 19.3    |
| Ant Design              | 6.7     |
| React Router            | 8.5     |
| TanStack Query          | 5.108   |
| i18next / react-i18next | 27 / 18 |
| Axios                   | 1.21    |
| Vite                    | 8.4     |

## Ranglar va dizayn (design tokens)

Hech bir komponentda rang qattiq yozilmaydi. Hammasi `packages/ui/src/tokens/` dan keladi:

| Fayl          | Nima                                                                            |
| ------------- | ------------------------------------------------------------------------------- |
| `palette.ts`  | prototipdagi xom ranglar (ko‘k, navy, binafsha, kulrang, status ranglari)       |
| `semantic.ts` | vazifaviy rollar: matn, fon, chegara, status “pill” ranglari, radiuslar, shrift |
| `brands.ts`   | ilova brendi: `merchant` (ko‘k #1652F0, navy sidebar)                           |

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

Ilova tuzilmasi:

```
src/
  app/          provayderlar, router, bo‘limlar ro‘yxati (menyu + marshrut + ruxsat bitta joyda)
  layout/       ilova karkasi, guard’lar
  features/<x>/ bo‘lim: sahifalar, komponentlar, api.ts (so‘rovlar + query key’lar), types.ts, routes.ts
  shared/       ilova ichidagi umumiy narsalar: http, sessiya va ruxsatlar, domen turlari
  locales/      tarjimalar
```

Qo‘shimcha:

- `shared/session` — foydalanuvchi, yuridik shaxslar (bir foydalanuvchi bir nechta STIR’da turli rolda), tanlangan shaxs, ruxsatlar (`access.ts`). Har bir kabinet so‘rovi `/merchants/{id}/…` ko‘rinishida tanlangan shaxsga bog‘langan.
- `shared/eds` — E-IMZO (ERI) imzosi. Haqiqiy E-IMZO adapteri (`eimzo/`, CAPIWS WebSocket). Imzoli amallar `useSignedAction` orqali: server hujjat beradi (`POST /merchants/{id}/signing-documents`), oyna uning matnini o‘zgartirmasdan ko‘rsatadi va E-IMZO shu matnni imzolaydi, so‘rovga `signingDocumentId` + `signature` qo‘shiladi; parolni sayt emas, E-IMZO o‘zi so‘raydi. To‘liq integratsiya, backend kontrakti va E-IMZO-SERVER sozlamasi: [docs/e-imzo.md](docs/e-imzo.md).

## Backend (MERCHANT-BFF)

So‘rovlar `VITE_API_URL` (`/api/v1`) ga ketadi. Lokal ishlaganda Vite ularni `VITE_API_PROXY` ga uzatadi (`apps/merchant/.env.development`, default — Dev: `https://merchant-cabinet.qrpay.uz`); cookie domeni va `Origin` proksida moslanadi. Kontrakt: Swagger «MERCHANT-BFF: Merchant kabineti».

```bash
# apps/merchant/.env.development.local — boshqa backend bilan ishlash uchun
VITE_API_PROXY=http://localhost:8080
```

Qoidalar bitta joyda — `packages/ui/src/api/http.ts` va `apps/merchant/src/shared/api.ts`:

- Javob konverti `{success, data, error}` shu yerda ochiladi; xato `ApiError` (`tag`, `params`, `correlationId`). Matn `describeError` orqali `errors:<KOD>` dan (`locales/*/errors.json`), bo‘lmasa server matni; 5xx da xato kodi (correlationId) qo‘shiladi.
- Access token (5 daqiqa) `sessionStorage` da; 401 da bitta umumiy `POST /auth/refresh` (`mc_rt` HttpOnly cookie + `X-CSRF-Token` = `XSRF-TOKEN` cookie) va so‘rov bir marta takrorlanadi. Sahifa ochilganda sessiya refresh cookie orqali jim tiklanadi.
- Har yozuvchi so‘rovga `Idempotency-Key` (UUID), takrorda o‘sha kalit; imzoli amallarda kalit — `signingDocumentId`.
- int64 id’lar javobda satrga aylantiriladi, yuborishda `numericId()`.
- Pul tiyinda keladi (`formatTiyin`, `tiyinToSum`), vaqt UTC — ekranda Toshkent vaqti (`formatDate`).
- BNPL mahsulot kodi `bnpl` (URL `/products/uzcard` qoladi). Dev hali ba’zi javoblarda `uzcard` qaytaradi — o‘qishda ikkalasi qabul qilinadi.
- Backendda hali yo‘q qismlar (503): terminallar sinxronlash va yangi terminallarni ulash, materiallar, oferta/imzo PDF’lari, yordam chati. Chat `config/env.ts` → `features.supportChat` bilan yashirilgan, o‘rniga yordam telefoni.
## Qoidalar

- Mahsulot nomlari: «UzCard BNPL» (`bnpl`), «Этическая рассрочка» / «Etik muddatli to‘lov» (`islamic`). «Акции» bo‘limi yo‘q.
- Faqat egasi ERI bilan imzolaydi.
- Ruxsatlar UI’da yashirish uchun; yakuniy tekshiruv backendda.
