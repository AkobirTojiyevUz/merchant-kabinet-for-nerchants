import type { Region } from '@/shared/types/domain';

/** A group lead sees the merchants of their agents and hands leads over between them. */
export type AgentRole = 'agent' | 'lead';

export interface Agent {
  id: string;
  name: string;
  /** Latin login for the agent app; the agent signs in with it or the phone. */
  login: string;
  phone: string;
  role: AgentRole;
  region: Region;
  /** Group lead of an agent (an agent with role `lead`). */
  leadId: string | null;
  /** Uzcard employee a group lead reports to. */
  manager: string | null;
  /** Registration links the agent has sent. */
  links: number;
  merchants: number;
  status: 'active' | 'blocked';
}

export interface NewAgent {
  name: string;
  login: string;
  phone: string;
  role: AgentRole;
  region: Region;
  leadId?: string;
}

export interface Bank {
  id: string;
  name: string;
  branches: number;
  admin: { name: string | null; phone: string };
  merchants: number;
  status: 'active' | 'invited' | 'blocked';
  /** Open block requests submitted by this bank. */
  openRequests: number;
  /** A block or unblock is waiting for the second employee. */
  pendingApproval?: boolean;
}

export interface NewBank {
  name: string;
  adminPhone: string;
  branchesFile: File;
}
