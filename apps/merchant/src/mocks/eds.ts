import { delay } from 'msw';
import dayjs from 'dayjs';
import { EdsError, type Certificate, type EdsClient } from '@/shared/eds/client';

/**
 * Keys a demo machine "has" in E-IMZO. Any key password of 4+ characters
 * signs; anything shorter is rejected as a wrong password.
 */
export const DEMO_CERTIFICATES: Certificate[] = [
  {
    id: 'cert-primer-savdo',
    holder: 'Каримов Алишер Бахромович',
    kind: 'director',
    orgName: 'ООО «Пример Савдо»',
    inn: '301234567',
    pinflMasked: null,
    validTo: '2027-03-14',
    expired: false,
  },
  {
    id: 'cert-primer-market',
    holder: 'Алимов Жасур Тахирович',
    kind: 'director',
    orgName: 'ООО «Пример Маркет»',
    inn: '301234568',
    pinflMasked: null,
    validTo: '2027-10-05',
    expired: false,
  },
  {
    id: 'cert-oila-mebel',
    holder: 'Юсупов Шерзод',
    kind: 'director',
    orgName: 'ЧП «Oila Mebel»',
    inn: '305900114',
    pinflMasked: null,
    validTo: '2027-09-20',
    expired: false,
  },
  {
    id: 'cert-halol-savdo',
    holder: 'Рахимова Нигора',
    kind: 'director',
    orgName: 'ООО «Halol Savdo»',
    inn: '306111222',
    pinflMasked: null,
    validTo: '2027-06-01',
    expired: false,
  },
  {
    id: 'cert-primer-logistik',
    holder: 'Каримов Алишер Бахромович',
    kind: 'director',
    orgName: 'ООО «Пример Логистик»',
    inn: '304876543',
    pinflMasked: null,
    validTo: '2027-08-02',
    expired: false,
  },
  {
    id: 'cert-yangi-savdo',
    holder: 'Турсунов Бобур',
    kind: 'director',
    orgName: 'ЧП «Yangi Savdo»',
    inn: '309876543',
    pinflMasked: null,
    validTo: '2028-03-01',
    expired: false,
  },
  {
    id: 'cert-karimov-trade',
    holder: 'Каримов Алишер Бахромович',
    kind: 'director',
    orgName: 'ЧП «Karimov Trade»',
    inn: '309112233',
    pinflMasked: null,
    validTo: '2027-11-30',
    expired: false,
  },
  {
    id: 'cert-personal',
    holder: 'Каримов Алишер Бахромович',
    kind: 'individual',
    orgName: null,
    inn: null,
    pinflMasked: '3120*****',
    validTo: '2026-03-02',
    expired: true,
  },
];

export const mockEdsClient: EdsClient = {
  isAvailable: () => Promise.resolve(true),
  async certificates() {
    await delay(300);
    return DEMO_CERTIFICATES.map((c) => ({ ...c, expired: dayjs(c.validTo).isBefore(dayjs()) }));
  },
  async sign(certificateId, password, challenge) {
    await delay(900);
    if (password.length < 4) throw new EdsError('wrong_password');
    if (!DEMO_CERTIFICATES.some((c) => c.id === certificateId)) throw new EdsError('failed');
    return btoa(`pkcs7:${certificateId}:${challenge}`);
  },
};
