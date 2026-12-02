import type { StaffRole } from '@/shared/types/domain';
import { unwrap } from '@uzcard/ui';
import { http } from '@/shared/api';

export interface CurrentUser {
  id: string;
  name: string;
  login: string;
  role: StaffRole;
}

export interface LoginPayload {
  login: string;
  password: string;
}

export const authApi = {
  login: (payload: LoginPayload) =>
    unwrap(http.post<{ token: string; user: CurrentUser }>('/auth/login', payload)),
  me: () => unwrap(http.get<CurrentUser>('/auth/me')),
  logout: () => unwrap(http.post<void>('/auth/logout')),
};
