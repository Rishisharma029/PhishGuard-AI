import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface AlertNotification {
  id: string;
  title: string;
  message: string;
  type: 'danger' | 'warning' | 'info';
  timestamp: string;
  read: boolean;
}

interface UIState {
  theme: 'dark' | 'light';
  sidebarOpen: boolean;
  activeModal: string | null;
  notifications: AlertNotification[];
  toggleTheme: () => void;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  setActiveModal: (modal: string | null) => void;
  addNotification: (notification: Omit<AlertNotification, 'id' | 'timestamp' | 'read'>) => void;
  markNotificationAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearNotifications: () => void;
}

const initialNotifications: AlertNotification[] = [
  {
    id: 'n1',
    title: 'Phishing Outbreak Detected',
    message: 'High density of Paypal credential harvesting sites detected in RU subnet.',
    type: 'danger',
    timestamp: new Date(Date.now() - 600000).toISOString(), // 10m ago
    read: false,
  },
  {
    id: 'n2',
    title: 'Model Re-trained Successfully',
    message: 'AI Model v2.4.1 deployment complete. F1-score improved to 99.4%.',
    type: 'info',
    timestamp: new Date(Date.now() - 3600000 * 3).toISOString(), // 3h ago
    read: false,
  },
  {
    id: 'n3',
    title: 'Suspicious Domain Spike',
    message: 'Registrar Pananames reporting 400% spike in security-themed domains.',
    type: 'warning',
    timestamp: new Date(Date.now() - 3600000 * 24).toISOString(), // 1d ago
    read: true,
  }
];

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      theme: 'dark',
      sidebarOpen: true,
      activeModal: null,
      notifications: initialNotifications,

      toggleTheme: () => set((state) => ({ theme: state.theme === 'dark' ? 'light' : 'dark' })),
      toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
      setSidebarOpen: (open) => set({ sidebarOpen: open }),
      setActiveModal: (modal) => set({ activeModal: modal }),

      addNotification: (n) => set((state) => ({
        notifications: [
          {
            ...n,
            id: Math.random().toString(36).substring(7),
            timestamp: new Date().toISOString(),
            read: false,
          },
          ...state.notifications
        ]
      })),

      markNotificationAsRead: (id) => set((state) => ({
        notifications: state.notifications.map(n => n.id === id ? { ...n, read: true } : n)
      })),

      markAllAsRead: () => set((state) => ({
        notifications: state.notifications.map(n => ({ ...n, read: true }))
      })),

      clearNotifications: () => set({ notifications: [] }),
    }),
    {
      name: 'phishguard-ui-storage',
      partialize: (state) => ({
        theme: state.theme,
        notifications: state.notifications,
      }),
    }
  )
);
