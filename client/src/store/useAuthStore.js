import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import api, { invalidateTokenCache } from '../lib/axios';
import { useSocketStore } from './useSocketStore';

export const useAuthStore = create(
  persist(
    (set, get) => ({
      authUser: null,
      isLoggingIn: false,
      isRegistering: false,
      error: null,

      register: async (credentials) => {
        set({ isRegistering: true, error: null });
        try {
          const res = await api.post('/auth/register', credentials);
          invalidateTokenCache(); // new token — bust the cache
          set({ authUser: res.data, isRegistering: false });
          useSocketStore.getState().connectSocket(res.data._id);
          return true;
        } catch (error) {
          set({ 
            error: error.response?.data?.message || 'Registration failed', 
            isRegistering: false 
          });
          return false;
        }
      },

      login: async (credentials) => {
        set({ isLoggingIn: true, error: null });
        try {
          const res = await api.post('/auth/login', credentials);
          invalidateTokenCache(); // new token — bust the cache
          set({ authUser: res.data, isLoggingIn: false });
          useSocketStore.getState().connectSocket(res.data._id);
          return true;
        } catch (error) {
          set({ 
            error: error.response?.data?.message || 'Login failed', 
            isLoggingIn: false 
          });
          return false;
        }
      },

      logout: () => {
        invalidateTokenCache(); // clear cached JWT
        set({ authUser: null });
        useSocketStore.getState().disconnectSocket();
        localStorage.removeItem('auth-storage');
      },

      checkAuth: async () => {
        try {
          const res = await api.get('/auth/me');
          // Update profile in case things changed
          set((state) => ({ 
            authUser: { ...state.authUser, ...res.data } 
          }));
          return true;
        } catch (error) {
          get().logout();
          return false;
        }
      },
      
      updateProfile: async (data) => {
        try {
            const res = await api.put('/users/profile', data);
            set((state) => ({ authUser: { ...state.authUser, ...res.data } }));
        } catch (error) {
            console.error(error);
        }
      }
    }),
    {
      name: 'auth-storage',
    }
  )
);
