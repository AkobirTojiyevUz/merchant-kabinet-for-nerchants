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
      not_connected: 'neutral',
    },
    merchant: { active: 'success', blocked: 'suspended' },
    offer: { signing: 'warning', current: 'success', previous: 'neutral', withdrawn: 'danger' },
    staff: { active: 'success', session_closed: 'neutral', blocked: 'danger', invited: 'warning' },
    agent: { active: 'success', blocked: 'neutral' },
    bank: { active: 'success', invited: 'warning', blocked: 'danger' },
    product: { published: 'success', hidden: 'neutral' },
  },
  'common',
);

export { Pill } from '@uzcard/ui';
