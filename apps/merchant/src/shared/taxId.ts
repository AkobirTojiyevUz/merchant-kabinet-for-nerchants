/**
 * `INN`: an organisation, 9 digits; `PINFL`: a sole proprietor (ЯТТ / YaTT), 14 digits. Also the
 * i18next context of texts that name the number or its holder (`common:inn_PINFL`).
 */
export type TaxIdType = 'INN' | 'PINFL';

const PINFL_LENGTH = 14;

/** The type the server sent, or the one the length tells when it sent none. */
export const taxIdTypeOf = (type: string | null | undefined, id: string | null | undefined): TaxIdType =>
  type === 'INN' || type === 'PINFL' ? type : id?.length === PINFL_LENGTH ? 'PINFL' : 'INN';
