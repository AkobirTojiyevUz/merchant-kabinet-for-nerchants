import type { Region } from '@/shared/types/domain';

export interface Agent {
  id: string;
  name: string;
  phone: string;
  region: Region;
  lead: string | null;
  merchants: number;
  status: 'active' | 'blocked';
}

export interface NewAgent {
  name: string;
  phone: string;
  region: Region;
}

export interface Bank {
  id: string;
  name: string;
  branches: number;
  admin: { name: string | null; phone: string };
  merchants: number;
  status: 'active' | 'invited';
  /** Open block requests submitted by this bank. */
  openRequests: number;
}

export interface NewBank {
  name: string;
  adminPhone: string;
  branchesFile: File;
}
