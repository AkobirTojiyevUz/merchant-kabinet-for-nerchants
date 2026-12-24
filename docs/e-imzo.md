# E-IMZO integratsiyasi (merchant kabineti)

Manba: rasmiy qo‘llanma [qo0p/e-imzo-doc](https://github.com/qo0p/e-imzo-doc) va uning demo kodi (`example.uz/php/demo`). Bu hujjat o‘sha qo‘llanmani bizning stekka (React frontend + backend + E-IMZO-SERVER) moslab beradi.

ERI quyidagi joylarda ishlatiladi:

| Qayerda                                          | Maqsad (`purpose`) | Nima imzolanadi                     | Backend tekshiruvi (E-IMZO-SERVER)                             |
| ------------------------------------------------ | ------------------ | ----------------------------------- | -------------------------------------------------------------- |
| Kirish — «Войти с ключом ЭЦП»                    | `auth`             | `/frontend/challenge` dan challenge | `/backend/auth`                                                |
| Ro‘yxatdan o‘tish — «Подписать ЭЦП и продолжить» | `auth`             | challenge                           | `/backend/auth`                                                |
| Oferta, terminal ulash, egani almashtirish       | `document`         | backend tayyorlagan matn            | `/frontend/timestamp/pkcs7` → `/backend/pkcs7/verify/attached` |

## 1. Uch xil kalit — aralashtirmang

|                   | API-KEY                                       | VPN-kalit                                                             | SiteID                                          |
| ----------------- | --------------------------------------------- | --------------------------------------------------------------------- | ----------------------------------------------- |
| Nima              | Domenga bog‘langan satr                       | `*.key` fayl + parol + truststore                                     | ID-CARD E-IMZO MOBILE dagi tizim identifikatori |
| Kim ishlatadi     | Brauzer → foydalanuvchi kompyuteridagi E-IMZO | Faqat E-IMZO-SERVER → `vpn.e-imzo.uz`                                 | Faqat mobil ID-karta ssenariysi                 |
| Qayerda saqlanadi | Frontend: `VITE_EIMZO_API_KEYS`               | Server: `config.properties` (`vpn.key.file.path`, `vpn.key.password`) | `config.properties`: `mobile.siteId`            |
| Maxfiymi          | Yo‘q (domenga bog‘langan)                     | **Ha** — faqat serverda                                               | Yo‘q                                            |

Hech biri foydalanuvchining ERI kaliti emas. Foydalanuvchi kaliti (PFX, ID-karta, token) va uning paroli foydalanuvchida qoladi: **sayt parolni hech qachon so‘ramaydi va ko‘rmaydi** — uni E-IMZO o‘z oynasida so‘raydi.

- API-KEY va VPN-kalitni **НИЦ НТ** beradi, ular alohida komplektlar.
- API-KEY bitta production domeniga beriladi (subdomen uchun alohida). IP-manzilga berilmaydi.
- `localhost` va `127.0.0.1` kalitlari kodga kiritilgan (`src/shared/eds/eimzo/index.ts`).
- Test domenida API-KEY o‘rniga E-IMZO tray-menyusida **«Режим разработчика»** yoqiladi.
- E-IMZO v6 API-KEY ni o‘zi yuklay oladi; eski versiyalar uchun ilova `apikey` buyrug‘ini o‘zi yuboradi.

## 2. Arxitektura

```mermaid
flowchart LR
  subgraph PC["Foydalanuvchi kompyuteri"]
    B["Brauzer: merchant kabineti"]
    E["E-IMZO.exe<br/>ws://127.0.0.1:64646<br/>wss://127.0.0.1:64443"]
  end
  subgraph DC["Bizning server"]
    N["Nginx"]
    API["Backend /api/v1"]
    S["E-IMZO-SERVER :8080"]
    R[("Redis<br/>(2+ instans uchun)")]
  end
  V["vpn.e-imzo.uz:3443<br/>(OCSP, TSA)"]

  B -- "CAPIWS (WebSocket)" --> E
  B -- HTTPS --> N --> API
  API -- "/frontend/challenge<br/>/backend/auth<br/>/frontend/timestamp/pkcs7<br/>/backend/pkcs7/verify/attached" --> S
  S --> R
  S -- VPN --> V
```

Frontend E-IMZO-SERVER ga **to‘g‘ridan-to‘g‘ri murojaat qilmaydi**: hammasi backend orqali (`/api/v1/eds/*`). Shunda `/backend/*` metodlari tashqariga ochilmaydi va backend `X-Real-IP` / `Host` sarlavhalarini o‘zi qo‘yadi.

## 3. Kirish (auth) ketma-ketligi

```mermaid
sequenceDiagram
  actor U as Foydalanuvchi
  participant F as Merchant kabineti
  participant E as E-IMZO.exe
  participant B as Backend
  participant S as E-IMZO-SERVER
  participant V as vpn.e-imzo.uz

  F->>E: version, apikey (sahifa ochilganda)
  F->>E: pfx.list_all_certificates
  E-->>F: kalitlar ro‘yxati (alias: CN, O, INN, PINFL, validTo)
  U->>F: kalitni tanlaydi, «Подписать»
  F->>B: GET /api/v1/eds/challenge
  B->>S: GET /frontend/challenge
  S-->>B: {challenge, ttl: 120}
  B-->>F: {challenge}  (Cache-Control: no-store)
  F->>E: pfx.load_key → keyId (xotirada saqlanadi)
  F->>E: pkcs7.create_pkcs7(base64(challenge), keyId, 'no')
  E-->>U: parol oynasi (E-IMZO ning o‘zi)
  U-->>E: parol, «Запомнить на 6 час.»
  E-->>F: PKCS#7 (base64)
  F->>B: POST /api/v1/auth/eds {pkcs7}
  B->>S: POST /backend/auth (X-Real-IP, Host)
  S->>V: sertifikat holati (OCSP)
  S-->>B: {status: 1, subjectCertificateInfo}
  Note over B: PINFL (1.2.860.3.16.1.2) bo‘yicha foydalanuvchini topadi,<br/>sessiya ochadi
  B-->>F: {next: 'done', accessToken} + mc_rt cookie
```

Ro‘yxatdan o‘tish xuddi shunday, faqat oxirgi so‘rov `POST /api/v1/registration/sessions {pkcs7}`; tashkilot rekvizitlari (`1.2.860.3.16.1.1` — yuridik INN, `O`, `CN`) sertifikatdan olinadi. Forma to‘ldirilgach `POST /registration/sessions/{id}/signing-document` ariza hujjatini (`document`, base64) qaytaradi; rahbar uni imzolaydi va imzo `POST …/complete {pkcs7, login, password, platformOfferAccepted}` ga ketadi. Javobda token yo‘q — front darhol `POST /auth/login` qiladi.

## 4. Hujjat imzolash ketma-ketligi

```mermaid
sequenceDiagram
  participant F as Merchant kabineti
  participant E as E-IMZO.exe
  participant B as Backend
  participant S as E-IMZO-SERVER

  F->>B: POST /api/v1/merchants/{id}/signing-documents {action, params}
  B-->>F: {id, text, expiresAt} — imzolanadigan aniq matn (10 daqiqa, bir martalik)
  F->>E: create_pkcs7(base64(text), keyId, 'no')
  E-->>F: PKCS#7 attached
  F->>B: amal so‘rovi {…, signingDocumentId: id, signature: pkcs7} + Idempotency-Key: id
  B->>S: POST /frontend/timestamp/pkcs7
  S-->>B: pkcs7 + timestamp
  B->>S: POST /backend/pkcs7/verify/attached
  S-->>B: {status: 1, pkcs7Info}
  Note over B: documentBase64 == kutilgan matn?<br/>signer INN == merchant INN?<br/>PKCS#7+TS va pkcs7Info ni arxivga yozadi
```

Muhim: backend `pkcs7Info.documentBase64` ni o‘zi bergan matn bilan **bayt-bayt** solishtiradi (bitta probel, BOM yoki boshqa qator oxiri ham farq qiladi).

Amallar va `params` (amal so‘rovidagi maydonlarning o‘zi): `offerSign {offerId}`, `productChange {action, product, tids, terms}`, `conditionChange {tid, product, op, term, newTerm}`, `terminalsConnect {tids, products, branchId}`, `ownerChange {previousOwner}` (yangi rahbar imzolaydi). Hujjat matni imzo oynasida o‘zgartirilmasdan ko‘rsatiladi. Rad etilgan amal (409, 422) hujjatni sarflamaydi: sababi tuzatilgach, o‘sha imzo va o‘sha `Idempotency-Key` bilan qayta yuboriladi (9 daqiqa ichida). Imzo, sertifikat yoki imzolovchi rad etilsa, yangi hujjat olinib qayta imzolanadi. Frontda bularning hammasi bitta `useSignedAction` (`shared/eds/useSignedAction.ts`) orqali.

## 5. Frontend tuzilishi

```
apps/merchant/src/shared/eds/
  types.ts               Certificate, EdsClient, EdsError (kodlar)
  client.ts              eds — E-IMZO klienti
  eimzo/capiws.ts        E-IMZO bilan WebSocket transport (vendor e-imzo.js o‘rniga, Promise + TS)
  eimzo/index.ts         adapter: versiya, API-KEY, sertifikatlar, load_key → keyId keshi, create_pkcs7
  api.ts                 GET /eds/challenge, POST /merchants/{id}/signing-documents
  SignatureProvider.tsx  «Подпись ЭЦП · E-IMZO» dialogi (parol maydoni YO‘Q)
  useSignature.ts        sign({ items, inn, document }) hook, xato matnlari
  useSignedAction.ts     imzoli amal: hujjat → E-IMZO → so‘rov (signingDocumentId + signature)
apps/merchant/src/features/auth/components/EdsLoginButton.tsx   «Войти с ключом ЭЦП»
```

### Parolni 6 soat eslab qolish (qo‘llanma 1.3)

- `load_key` har chaqiruvda **yangi** `keyId` beradi; parol aynan shu `keyId` sessiyasida saqlanadi.
- Shuning uchun adapter `keyId` ni sahifa xotirasida 23 soat saqlaydi (E-IMZO sessiyasi 24 soat) va keyingi imzolarda qayta ishlatadi. Sessiya topilmasa — bir marta qayta `load_key`.
- Foydalanuvchi E-IMZO oynasida «Запомнить на 6 час.» belgisini qo‘ysa, 6 soat davomida parol so‘ralmaydi. Sahifa yangilansa — xotira tozalanadi, parol yana so‘raladi (bu kutilgan xatti-harakat).
- `verify_password` ishlatilmaydi: u eslab qolishni 1 daqiqagacha qisqartiradi.

### Xato kodlari (`EdsError.code`)

| Kod              | Sabab                                                        | Foydalanuvchiga                  |
| ---------------- | ------------------------------------------------------------ | -------------------------------- |
| `not_installed`  | WebSocket ochilmadi — E-IMZO o‘rnatilmagan yoki ishlamayapti | «E-IMZO не найден…»              |
| `outdated`       | E-IMZO < 3.37                                                | «Установлена устаревшая версия…» |
| `api_key`        | E-IMZO API-KEY ni rad etdi                                   | «E-IMZO не разрешил работу…»     |
| `wrong_password` | `BadPaddingException`                                        | «Неверный пароль ключа ЭЦП»      |
| `cancelled`      | foydalanuvchi dialogni yopdi                                 | jim                              |
| `failed`         | boshqa (`reason` E-IMZO dan)                                 | «Не удалось подписать…»          |

## 6. Backend kontrakti (`/api/v1`)

| Metod va yo‘l                   | Body                | Javob                             | Backend ichida                                                       |
| ------------------------------- | ------------------- | --------------------------------- | -------------------------------------------------------------------- |
| `GET /eds/challenge`            | —                   | `{challenge}`, `no-store`         | `GET /frontend/challenge`                                            |
| `POST /merchants/{id}/signing-documents` | `{action, params}` | `{id, text, expiresAt}`  | amal uchun kanonik matn (10 daqiqa, bir martalik)                    |
| `POST /auth/eds`                | `{pkcs7}`           | `LoginResult` / 401 / 404         | `POST /backend/auth`; PINFL bo‘yicha foydalanuvchi; 404 `merchant.AUTH_EDS_NOT_LINKED` |
| `POST /registration/sessions`   | `{pkcs7}`           | `RegistrationSession` / 409 / 422 | `POST /backend/auth`; yuridik INN yo‘q → 422 `merchant.ONBOARDING_NOT_ORGANISATION` |
| amal endpointlari               | `{…, signingDocumentId, signature}` | —                  | timestamp → verify/attached → matn va INN solishtiruvi → arxiv       |

E-IMZO-SERVER ga har so‘rovda sarlavhalar: `X-Real-IP: <foydalanuvchi IP>`, `Host: <sayt domeni>`. Body — xom base64 (JSON emas).

`/backend/auth` status kodlari va bizning javob:

| status      | Ma’nosi                                                     | Backend javobi                                                          |
| ----------- | ----------------------------------------------------------- | ----------------------------------------------------------------------- |
| 1           | muvaffaqiyat                                                | sessiya                                                                 |
| -1          | sertifikat holatini tekshirib bo‘lmadi (ko‘pincha VPN yo‘q) | **503** — bu infratuzilma xatosi, rad etish emas; `/ping` ni tekshiring |
| -5          | imzo vaqti oynadan tashqarida (kompyuter soati)             | 401, «sana va vaqtni tekshiring»                                        |
| -10/-11/-12 | imzo yoki sertifikat yaroqsiz                               | 401                                                                     |
| -20         | challenge topilmadi yoki eskirgan (TTL 120 s)               | 401, qayta urinish                                                      |
| -24/-25     | sertifikat siyosati / CA ruxsat etilmagan                   | 401                                                                     |

## 7. E-IMZO-SERVER ni o‘rnatish

> E-IMZO-SERVER **faqat rasmiy kanaldan** olinadi (litsenziya shartnomasi va dogovordan keyin beriladigan Telegram-kanal). Ommaviy Docker-image va boshqa manbalardan olingan nusxalar ishlatilmaydi.

Talablar: JRE 1.8 (Docker: `amazoncorretto:8-alpine3.22-jre`), `vpn.e-imzo.uz:3443` ga ulanish (test: `testvpn.e-imzo.uz:2443`, faqat O‘zbekiston IP lardan), VPN-kalitlar va `config.properties`.

```properties
listen.ip=0.0.0.0
listen.port=8080

vpn.tls.enabled=yes
vpn.connect.host=vpn.e-imzo.uz
vpn.connect.port=3443

vpn.key.file.path=keys/<domen>-<sana>.key
vpn.key.password=<НИЦ НТ bergan parol>
vpn.truststore.file.path=keys/vpn.jks
tsp.jks.file.path=keys/truststore.jks

# 2 va undan ortiq instans bo‘lsa
cache.type=redis
cache.redis.host=127.0.0.1
cache.redis.port=6379
cache.redis.password=<parol>
cache.redis.db=0
```

Ishga tushirish: v1.x — `java -Dfile.encoding=UTF-8 -jar e-imzo-server.jar config.properties`; v2.x — `java -Dfile.encoding=UTF-8 -jar e-imzo-server.jar start --config config.properties`.

Tekshirish: `curl http://127.0.0.1:8080/ping` (VPN ulanishi, `vpnKeyInfo.validTo` — kalit muddati), `curl http://127.0.0.1:8080/info` (versiya, server vaqti).

Nginx: E-IMZO-SERVER tashqariga ochilmaydi; agar `/frontend` ni to‘g‘ridan-to‘g‘ri proksilash kerak bo‘lsa, faqat `location /frontend`, hech qachon `/backend`.

**Test va prod komplektlarini aralashtirmang:** test PFX faqat test VPN li server bilan, prod PFX faqat prod VPN bilan tekshiriladi (aks holda `ocsp url is disallowed`).

## 8. Lokal ishlab chiqish va test

1. Haqiqiy E-IMZO + Dev backend (`VITE_API_PROXY`, default `https://merchant-cabinet.qrpay.uz`):
   - Yangi kalit bilan avval «Регистрация» dan o‘ting: ro‘yxatdan o‘tgach shu kalit bilan «Войти с ключом ЭЦП» ishlaydi. Ro‘yxatdan o‘tmagan kalit → «ключ не привязан» (to‘g‘ri xatti-harakat).
   - E-IMZO ni [e-imzo.soliq.uz](https://e-imzo.soliq.uz/) dan o‘rnating, test PFX fayllarni `C:\DSKEYS` ga qo‘ying.
   - `http://localhost:5174` da API-KEY avtomatik (kodga kiritilgan).
   - Test domenida — E-IMZO tray → «Режим разработчика».
   - ID-karta emulyatori: tray → Разработка → Эмулятор ID-карты → `wss://test.e-imzo.uz/idcard-emulator`; test kalit: `https://test.e-imzo.uz/registrator/public/ckc.html`. Faqat test uchun.
2. Windows da E-IMZO ishga tushmasa (administrator sifatida): `netsh int ipv4 set dynamicport tcp start=1025 num=64510`.

## 9. Production uchun tekshiruv ro‘yxati

- [ ] НИЦ НТ bilan shartnoma; E-IMZO-SERVER rasmiy kanaldan.
- [ ] Production domen (masalan `merchant.uzcard.uz`) uchun **API-KEY** → `VITE_EIMZO_API_KEYS=merchant.uzcard.uz=…`.
- [ ] Prod **VPN-kalit** + truststore serverda; `/ping` 200; kalit muddati monitoringda (`vpnKeyInfo.validTo`).
- [ ] E-IMZO-SERVER faqat ichki tarmoqda; `/backend/*` tashqaridan yopiq.
- [ ] Backend endpointlari (6-bo‘lim), `X-Real-IP`/`Host` sarlavhalari, `status = -1` → 503.
- [ ] Foydalanuvchi ↔ sertifikat bog‘lanishi PINFL bo‘yicha; egasi uchun yuridik INN tekshiruvi.
- [ ] Imzolangan hujjatlar arxivi: PKCS#7 + timestamp + `pkcs7Info` + imzolovchi, vaqt, versiya (audit).
- [ ] 2+ instans bo‘lsa Redis.

## 10. Hali qilinmagan (keyingi bosqich)

- **USB-token / ID-karta (kompyuterda)**: E-IMZO `create_pkcs7` ga `id = "ckc"` (`"idcard"`, `"baikey"`) beriladi; ro‘yxatda alohida variant sifatida qo‘shish kerak (E-IMZO ≥ 4.86).
- **ID-CARD E-IMZO MOBILE** (telefon + NFC ID-karta, QR/deeplink): `mobile.siteId`, Redis, `UPLOAD URL = https://<domen>/frontend/mobile/upload` (aynan shu yo‘l), `/frontend/mobile/auth|sign|status`, `/backend/mobile/authenticate|verify`. Avval ИС «ID-CARD E-IMZO MOBILE» da ro‘yxatdan o‘tib SiteID olish kerak.
