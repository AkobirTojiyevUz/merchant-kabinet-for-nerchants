const LEGAL_FORM = /^\s*(ООО|ЧП|ИП|АО|СП|OOO|XK|MChJ|YaTT)\s+/i;

/** «ООО «Пример Савдо»» → «Пример Савдо»: the default trade name shown to buyers. */
export const tradeNameFrom = (legalName: string) =>
  legalName.replace(LEGAL_FORM, '').replace(/[«»"]/g, '').trim();

const MAP: Record<string, string> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  ғ: 'g',
  д: 'd',
  е: 'e',
  ё: 'yo',
  ж: 'j',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  қ: 'q',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  ў: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'kh',
  ҳ: 'h',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'sh',
  ъ: '',
  ы: 'y',
  ь: '',
  э: 'e',
  ю: 'yu',
  я: 'ya',
};

export const transliterate = (text: string) => [...text.toLowerCase()].map((ch) => MAP[ch] ?? ch).join('');

/** «Каримов Алишер Бахромович» → `a.karimov`; falls back to `director`. */
export function defaultLogin(fullName: string) {
  const [surname, name] = fullName.trim().split(/\s+/);
  if (!surname || !name) return 'director';
  const login = `${transliterate(name)[0]}.${transliterate(surname)}`.replace(/[^a-z0-9.-]/g, '');
  return login.length >= 4 ? login : 'director';
}

export const LOGIN_PATTERN = /^[a-z0-9][a-z0-9.-]{3,31}$/;
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
