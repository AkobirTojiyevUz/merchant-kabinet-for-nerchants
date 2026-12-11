import { queryOptions } from '@tanstack/react-query';
import type { Approval } from '@/features/approvals/types';
import type { Agent, Bank, NewAgent, NewBank } from './types';
import { unwrap } from '@uzcard/ui';
import { http } from '@/shared/api';

function bankForm({ name, adminPhone, branchesFile }: NewBank) {
  const body = new FormData();
  body.append('name', name);
  body.append('adminPhone', adminPhone);
  body.append('branchesFile', branchesFile);
  return body;
}

export const partnersApi = {
  agents: () => unwrap(http.get<Agent[]>('/agents')),
  createAgent: (agent: NewAgent) => unwrap(http.post<Agent>('/agents', agent)),
  setAgentStatus: ({ id, status }: Pick<Agent, 'id' | 'status'>) =>
    unwrap(http.patch<Agent>(`/agents/${id}`, { status })),
  setAgentLead: ({ id, leadId }: { id: string; leadId: string }) =>
    unwrap(http.put<Agent>(`/agents/${id}/lead`, { leadId })),
  resetAgentPassword: (id: string) => unwrap(http.post<void>(`/agents/${id}/reset-password`)),
  transferLeads: (id: string) => unwrap(http.post<void>(`/agents/${id}/transfer-leads`)),

  banks: () => unwrap(http.get<Bank[]>('/banks')),
  createBank: (bank: NewBank) => unwrap(http.post<Bank>('/banks', bankForm(bank))),
  setBankBlocked: ({ id, blocked }: { id: string; blocked: boolean }) =>
    unwrap(http.post<Approval>(`/banks/${id}/${blocked ? 'block' : 'unblock'}`)),
};

export const partnerKeys = {
  all: ['partners'] as const,
  agents: () => [...partnerKeys.all, 'agents'] as const,
  banks: () => [...partnerKeys.all, 'banks'] as const,
};

export const partnerQueries = {
  agents: () => queryOptions({ queryKey: partnerKeys.agents(), queryFn: partnersApi.agents }),
  banks: () => queryOptions({ queryKey: partnerKeys.banks(), queryFn: partnersApi.banks }),
};
