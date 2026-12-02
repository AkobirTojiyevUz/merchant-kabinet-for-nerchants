import { checkPassword } from '@uzcard/ui';

/** True when the new password and its confirmation satisfy the policy (enables submit buttons). */
export const passwordReady = (values: { password?: string; confirm?: string }) =>
  checkPassword(values.password ?? '', values.confirm ?? '').valid;
