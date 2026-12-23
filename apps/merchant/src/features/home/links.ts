import { cabinetPath, canOpen, type SectionKey } from '@/app/sections';
import type { Access } from '@/shared/session/access';
import type { AttentionKind } from './types';

interface Target {
  section: SectionKey;
  /** Query the list opens with: exactly the rows the figure counts. */
  filter?: Record<string, string>;
}

/** Where each issue is solved, most urgent first. The reason of a block is told in its notification. */
const ATTENTION: Record<AttentionKind, Target> = {
  blocked: { section: 'notifications' },
  offer: { section: 'offers' },
  terminalErrors: { section: 'terminals', filter: { status: 'error' } },
  suspended: { section: 'terminals', filter: { status: 'suspended' } },
  unpublishedBranches: { section: 'branches', filter: { filter: 'unpublished' } },
  newTerminals: { section: 'terminals', filter: { new: '1' } },
};

export const ATTENTION_ORDER = Object.keys(ATTENTION) as AttentionKind[];

/** Undefined when the user may not open the section. */
export const attentionPath = (kind: AttentionKind, access: Access) => {
  const { section, filter } = ATTENTION[kind];
  return canOpen(section, access) ? cabinetPath(section, filter) : undefined;
};
