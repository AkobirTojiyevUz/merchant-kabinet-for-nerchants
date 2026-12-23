import { createStatusBadge } from '@uzcard/ui';

/** Which tone every merchant-side status gets; labels live in `common:status.*`. */
export const StatusBadge = createStatusBadge(
  {
    productStatus: {
      active: 'success',
      pending: 'warning',
      error: 'error',
      rejected: 'danger',
      suspended: 'suspended',
      none: 'neutral',
      nofit: 'neutral',
      unknown: 'neutral',
    },
    productAggregate: {
      active: 'success',
      pending: 'warning',
      error: 'error',
      suspended: 'suspended',
      none: 'neutral',
      unknown: 'neutral',
    },
    operation: { ok: 'success', refund: 'neutral', cancel: 'danger' },
    branch: { visible: 'success', unpublished: 'warning', archived: 'neutral' },
    moderation: { none: 'neutral', review: 'warning', ok: 'success', rejected: 'danger' },
    employee: { active: 'success', invited: 'info', expired: 'warning', blocked: 'danger' },
    offer: {
      signed: 'success',
      awaiting: 'warning',
      overdue: 'suspended',
      archived: 'neutral',
      notConnected: 'neutral',
    },
    condition: { pending: 'warning', active: 'success', suspended: 'neutral' },
    certificate: { valid: 'success', expired: 'danger' },
  },
  'common',
);

export { Pill } from '@uzcard/ui';
