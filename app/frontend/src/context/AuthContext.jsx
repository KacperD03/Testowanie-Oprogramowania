import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { apiRequest, getStoredToken, setStoredToken } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => getStoredToken());
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toast, setToast] = useState(null);
  const [lastListEvent, setLastListEvent] = useState(null);

  const loadNotifications = useCallback(async () => {
    try {
      const data = await apiRequest('/api/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (_err) {
      // ignore transient error
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      const stored = getStoredToken();
      if (!stored) {
        if (active) setLoading(false);
        return;
      }
      try {
        const data = await apiRequest('/api/auth/me');
        if (active) {
          setUser(data.user);
          setToken(stored);
          await loadNotifications();
        }
      } catch (_err) {
        setStoredToken(null);
        if (active) {
          setUser(null);
          setToken(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [loadNotifications]);

  useEffect(() => {
    if (!token || !user) return undefined;

    const socket = io(window.location.origin, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socket.on('list:changed', (event) => {
      setLastListEvent({ ...event, receivedAt: Date.now() });
    });

    socket.on('notification:new', (notif) => {
      setNotifications((prev) => [notif, ...prev].slice(0, 30));
      setUnreadCount((prev) => prev + 1);
      setToast(notif.message);
    });

    return () => {
      socket.disconnect();
    };
  }, [token, user]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  const login = useCallback(
    async ({ email, password }) => {
      const data = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      setStoredToken(data.token);
      setToken(data.token);
      setUser(data.user);
      await loadNotifications();
      return data.user;
    },
    [loadNotifications]
  );

  const register = useCallback(
    async ({ name, email, password, confirmPassword }) => {
      const data = await apiRequest('/api/auth/register', {
        method: 'POST',
        body: { name, email, password, confirmPassword },
      });
      setStoredToken(data.token);
      setToken(data.token);
      setUser(data.user);
      setNotifications([]);
      setUnreadCount(0);
      return data.user;
    },
    []
  );

  const logout = useCallback(() => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
    setNotifications([]);
    setUnreadCount(0);
    setToast(null);
  }, []);

  const markAllRead = useCallback(async () => {
    try {
      await apiRequest('/api/notifications/read-all', { method: 'PATCH' });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (_err) {
      // ignore
    }
  }, []);

  const value = {
    user,
    token,
    loading,
    notifications,
    unreadCount,
    toast,
    dismissToast: () => setToast(null),
    lastListEvent,
    login,
    register,
    logout,
    markAllRead,
    loadNotifications,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
