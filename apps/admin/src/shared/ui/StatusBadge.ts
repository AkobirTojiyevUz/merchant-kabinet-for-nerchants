import { createStatusBadge } from '@uzcard/ui';

/** Which tone every admin-side status gets; labels live in `common:status.*`. */
export const StatusBadge = createStatusBadge(
  {
    terminal: {
      active: 'success',
      pending: 'warning',
      error: 'error',
      rejected: 'danger',
      suspended: 'suspended',
      disabled: 'neutral',
    },
    merchant: { active: 'success', blocked: 'suspended' },
    offer: { signing: 'warning', current: 'success', previous: 'neutral' },
    staff: { active: 'success', session_closed: 'neutral', blocked: 'danger' },
    agent: { active: 'success', blocked: 'neutral' },
    bank: { active: 'success', invited: 'warning' },
    product: { published: 'success', draft: 'neutral' },
  },
  'common',
);

export { Pill } from '@uzcard/ui';
