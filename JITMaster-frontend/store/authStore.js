import { create } from 'zustand';
import api from '../lib/api';

const useAuthStore = create((set, get) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: true,

  initialize: async () => {
    if (typeof window === 'undefined') return;
    const token = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');

    if (token && storedUser) {
      set({ token, user: JSON.parse(storedUser), isAuthenticated: true });
      try {
        const res = await api.get('/auth/me');
        const user = res.data.data || res.data;
        set({ user, isLoading: false });
        localStorage.setItem('user', JSON.stringify(user));
      } catch {
        set({ user: null, token: null, isAuthenticated: false, isLoading: false });
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    } else {
      set({ isLoading: false });
    }
  },

  login: async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    const data = res.data.data || res.data;
    const { access_token, user } = data;

    localStorage.setItem('token', access_token);
    localStorage.setItem('user', JSON.stringify(user));
    set({ token: access_token, user, isAuthenticated: true, isLoading: false });
    return user;
  },

  register: async (userData) => {
    const res = await api.post('/auth/register', userData);
    const data = res.data.data || res.data;
    const { access_token, user } = data;

    localStorage.setItem('token', access_token);
    localStorage.setItem('user', JSON.stringify(user));
    set({ token: access_token, user, isAuthenticated: true, isLoading: false });
    return user;
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    set({ user: null, token: null, isAuthenticated: false });
  },

  updateUser: (userData) => {
    const current = get().user;
    const updated = { ...current, ...userData };
    localStorage.setItem('user', JSON.stringify(updated));
    set({ user: updated });
  },
}));

export default useAuthStore;
