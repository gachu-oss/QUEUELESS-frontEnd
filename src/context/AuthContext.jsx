import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { UNAUTHORIZED_EVENT, shouldUseMocks } from '../services/api';
import { getCurrentUser } from '../services/queueService';

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const savedUser = localStorage.getItem('queueless_user');
    return savedUser ? JSON.parse(savedUser) : null;
  } catch {
    localStorage.removeItem('queueless_user');
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);

  const login = useCallback((userData, token) => {
    localStorage.setItem('queueless_token', token);
    localStorage.setItem('queueless_user', JSON.stringify(userData));
    setUser(userData);
  }, []);

  const updateUser = useCallback((nextUser) => {
    localStorage.setItem('queueless_user', JSON.stringify(nextUser));
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('queueless_token');
    localStorage.removeItem('queueless_user');
    setUser(null);
  }, []);

  useEffect(() => {
    function handleUnauthorized() {
      setUser(null);
    }

    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
  }, []);

  useEffect(() => {
    if (shouldUseMocks()) return undefined;
    const token = localStorage.getItem('queueless_token');
    if (!token) return undefined;

    let active = true;
    (async () => {
      try {
        const freshUser = await getCurrentUser();
        if (active && freshUser) {
          localStorage.setItem('queueless_user', JSON.stringify(freshUser));
          setUser(freshUser);
        }
      } catch {
        // 401 is handled by the Axios interceptor via UNAUTHORIZED_EVENT
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, updateUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// oxlint-disable-next-line react/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}
