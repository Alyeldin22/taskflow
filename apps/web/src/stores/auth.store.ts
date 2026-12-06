import { create } from 'zustand';
import type { UserDto } from '@taskflow/shared';

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

interface AuthState {
  status: AuthStatus;
  user: UserDto | null;
  /** Kept in memory only — never persisted to localStorage, so XSS cannot read it from storage. */
  accessToken: string | null;
  setSession: (user: UserDto, accessToken: string) => void;
  setUser: (user: UserDto) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>()((set) => ({
  status: 'loading',
  user: null,
  accessToken: null,
  setSession: (user, accessToken) => set({ status: 'authenticated', user, accessToken }),
  setUser: (user) => set({ user }),
  clearSession: () => set({ status: 'unauthenticated', user: null, accessToken: null }),
}));
