import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type UserRole = 'admin' | 'officer' | 'user';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  createdAt: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, role?: UserRole) => Promise<void>;
  register: (name: string, email: string) => Promise<void>;
  logout: () => void;
  updateProfile: (updates: Partial<User>) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: {
        id: '1',
        name: 'Alex Mercer',
        email: 'alex.mercer@phishguard.ai',
        role: 'admin',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
        createdAt: '2026-01-01T00:00:00Z',
      },
      token: 'mock-jwt-token-xyz',
      isAuthenticated: true,
      isLoading: false,

      login: async (email, role = 'admin') => {
        set({ isLoading: true });
        // Simulate API latency
        await new Promise((resolve) => setTimeout(resolve, 800));

        const mockUser: User = {
          id: Math.random().toString(36).substring(7),
          name: email.split('@')[0].replace('.', ' ').replace(/\b\w/g, c => c.toUpperCase()),
          email,
          role,
          avatar: `https://api.dicebear.com/7.x/adventurer/svg?seed=${email}`,
          createdAt: new Date().toISOString(),
        };

        set({
          user: mockUser,
          token: 'mock-jwt-token-' + Math.random().toString(36).substring(7),
          isAuthenticated: true,
          isLoading: false,
        });
      },

      register: async (name, email) => {
        set({ isLoading: true });
        await new Promise((resolve) => setTimeout(resolve, 1000));

        const mockUser: User = {
          id: Math.random().toString(36).substring(7),
          name,
          email,
          role: 'user', // Default registered user role
          avatar: `https://api.dicebear.com/7.x/adventurer/svg?seed=${email}`,
          createdAt: new Date().toISOString(),
        };

        set({
          user: mockUser,
          token: 'mock-jwt-token-' + Math.random().toString(36).substring(7),
          isAuthenticated: true,
          isLoading: false,
        });
      },

      logout: () => {
        set({
          user: null,
          token: null,
          isAuthenticated: false,
        });
      },

      updateProfile: (updates) => {
        set((state) => ({
          user: state.user ? { ...state.user, ...updates } : null,
        }));
      },
    }),
    {
      name: 'phishguard-auth-storage',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
