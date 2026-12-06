import type { AuthResponse, LoginInput, RegisterInput, UserDto } from '@taskflow/shared';
import { api, unwrap } from '@/lib/api/client';

export const authApi = {
  login: (input: LoginInput) => unwrap<AuthResponse>(api.post('/auth/login', input)),
  register: (input: RegisterInput) => unwrap<AuthResponse>(api.post('/auth/register', input)),
  logout: () => api.post('/auth/logout'),
  me: () => unwrap<UserDto>(api.get('/auth/me')),
};
