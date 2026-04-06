import { create } from 'zustand';
import { io } from 'socket.io-client';

const URL = import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL.replace('/api', '') : 'http://localhost:5005';

export const useSocketStore = create((set, get) => ({
  socket: null,
  notifications: [],
  unreadCount: 0,
  isConnected: false,
  unreadMessages: 0,
  newMessageCallbacks: [],

  connectSocket: (userId) => {
    if (!userId) return;
    if (get().socket?.connected) return;

    const socket = io(URL);

    socket.on('connect', () => {
      set({ isConnected: true });
      socket.emit('joinRoom', userId);
    });

    socket.on('disconnect', () => {
      set({ isConnected: false });
    });

    // Notifications
    socket.on('notification', (newNotification) => {
      set((state) => ({
        notifications: [newNotification, ...state.notifications],
        unreadCount: state.unreadCount + 1,
      }));
    });

    // Direct Messages
    socket.on('newMessage', (message) => {
      set((state) => ({ unreadMessages: state.unreadMessages + 1 }));
      // Call any registered chat callbacks (used by Chat page to append messages)
      get().newMessageCallbacks.forEach((cb) => cb(message));
    });

    set({ socket });
  },

  disconnectSocket: () => {
    const socket = get().socket;
    if (socket) {
      socket.disconnect();
      set({ socket: null, isConnected: false });
    }
  },

  setNotifications: (notifications) => {
    const unread = notifications.filter((n) => !n.read).length;
    set({ notifications, unreadCount: unread });
  },

  markAsRead: (notificationId) => {
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n._id === notificationId ? { ...n, read: true } : n
      ),
      unreadCount: Math.max(0, state.unreadCount - 1),
    }));
  },

  setUnreadMessages: (count) => set({ unreadMessages: count }),
  clearUnreadMessages: () => set({ unreadMessages: 0 }),

  // Chat page registers a callback to receive live messages
  registerMessageCallback: (cb) => {
    set((state) => ({ newMessageCallbacks: [...state.newMessageCallbacks, cb] }));
    return () => {
      set((state) => ({ newMessageCallbacks: state.newMessageCallbacks.filter((c) => c !== cb) }));
    };
  },
}));

