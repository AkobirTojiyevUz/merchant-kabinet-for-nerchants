export type PasswordRule = 'minLength' | 'lettersDigits' | 'uppercase' | 'match';

const CHECKS: Record<PasswordRule, (password: string, confirm: string) => boolean> = {
  minLength: (p) => p.length >= 10,
  lettersDigits: (p) => /[a-zа-яё]/i.test(p) && /\d/.test(p),
  uppercase: (p) => /[A-ZА-ЯЁ]/.test(p),
  match: (p, c) => p.length > 0 && p === c,
};

export const PASSWORD_RULES = Object.keys(CHECKS) as PasswordRule[];

/** Platform password policy (same for merchants, employees and resets). */
export function checkPassword(password: string, confirm: string) {
  const results = Object.fromEntries(
    PASSWORD_RULES.map((rule) => [rule, CHECKS[rule](password, confirm)]),
  ) as Record<PasswordRule, boolean>;
  return { results, valid: PASSWORD_RULES.every((rule) => results[rule]) };
}
