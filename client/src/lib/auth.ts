import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { queryClient } from './queryClient';

interface AdminAuthState {
  isAuthenticated: boolean;
  admin: { id: string; username: string } | null;
  token: string | null;
  login: (admin: { id: string; username: string }, token: string) => void;
  logout: () => void;
}

interface ResellerAuthState {
  isAuthenticated: boolean;
  reseller: { id: string; username: string; credits: number; isActive: boolean; isBanned: boolean } | null;
  token: string | null;
  login: (reseller: { id: string; username: string; credits: number; isActive: boolean; isBanned: boolean }, token: string) => void;
  logout: () => void;
  updateCredits: (credits: number) => void;
  checkBanStatus: () => boolean;
}

// Helper function to clear all cached data
const clearAllCache = () => {
  // Cancel any in-flight queries first
  queryClient.cancelQueries();
  // Clear all cached data
  queryClient.clear();
};

export const useAdminAuth = create<AdminAuthState>()(
  persist(
    (set) => ({
      isAuthenticated: false,
      admin: null,
      token: null,
      login: (admin, token) => {
        // Clear cache before setting new admin data
        clearAllCache();
        set({ isAuthenticated: true, admin, token });
      },
      logout: () => {
        // Clear all cached data on logout
        clearAllCache();
        set({ isAuthenticated: false, admin: null, token: null });
      },
    }),
    {
      name: 'admin-auth-storage',
    }
  )
);

export const useResellerAuth = create<ResellerAuthState>()(
  persist(
    (set, get) => ({
      isAuthenticated: false,
      reseller: null,
      token: null,
      login: (reseller, token) => {
        // Clear cache before setting new reseller data
        clearAllCache();
        set({ isAuthenticated: true, reseller, token });
      },
      logout: () => {
        // Clear all cached data on logout
        clearAllCache();
        set({ isAuthenticated: false, reseller: null, token: null });
      },
      updateCredits: (credits) => {
        const current = get().reseller;
        if (current) {
          set({ reseller: { ...current, credits } });
        }
      },
      checkBanStatus: () => {
        const current = get().reseller;
        if (current?.isBanned) {
          // Clear all cached data when banned
          clearAllCache();
          set({ isAuthenticated: false, reseller: null, token: null });
          return true;
        }
        return false;
      },
    }),
    {
      name: 'reseller-auth-storage',
    }
  )
);
