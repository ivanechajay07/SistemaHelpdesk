import { create } from 'zustand';
import api from '../lib/axios';

export interface AppNotification {
  type: 'TICKET_CREATED' | 'PASSWORD_CHANGED' | 'USER_PENDING' | 'TASK_ASSIGNED' | 'TASK_COMPLETED';
  title: string;
  description: string;
  date: string | null;
  refId: number | null;
}

interface NotificationsState {
  items: AppNotification[];
  loading: boolean;
  fetchNotifications: () => Promise<void>;
  dismissNotification: (notification: AppNotification) => void;
  activatePendingUser: (id: number) => Promise<void>;
  rejectPendingUser: (id: number) => Promise<void>;
}

const DISMISS_KEY = 'notif_dismissed_v1';

const notificationKey = (n: AppNotification) =>
  `${n.type}:${n.refId ?? ''}:${n.date ?? ''}:${n.title}`;

const loadDismissed = (): string[] => {
  try {
    const raw = localStorage.getItem(DISMISS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((key) => typeof key === 'string') : [];
  } catch {
    return [];
  }
};

const saveDismissed = (keys: string[]) => {
  try {
    localStorage.setItem(DISMISS_KEY, JSON.stringify(keys.slice(-300)));
  } catch {
    /* almacenamiento lleno o no disponible */
  }
};

export const useNotificationsStore = create<NotificationsState>((set, get) => ({
  items: [],
  loading: false,
  fetchNotifications: async () => {
    set({ loading: true });
    try {
      const { data } = await api.get<AppNotification[]>('/notifications');
      const dismissed = new Set(loadDismissed());
      set({ items: data.filter((n) => !dismissed.has(notificationKey(n))) });
    } catch {
      set({ items: [] });
    } finally {
      set({ loading: false });
    }
  },
  dismissNotification: (notification) => {
    const key = notificationKey(notification);
    const dismissed = loadDismissed().filter((k) => k !== key);
    dismissed.push(key);
    saveDismissed(dismissed);
    set((state) => ({ items: state.items.filter((n) => notificationKey(n) !== key) }));
  },
  activatePendingUser: async (id) => {
    await api.post(`/users/${id}/activate`);
    await get().fetchNotifications();
  },
  rejectPendingUser: async (id) => {
    await api.post(`/users/${id}/reject`);
    await get().fetchNotifications();
  },
}));
