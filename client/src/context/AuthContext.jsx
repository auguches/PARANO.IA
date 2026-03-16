import { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../utils/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  async function checkAuth() {
    const session = localStorage.getItem('paranoia_session');
    if (!session) {
      setLoading(false);
      return;
    }

    try {
      const data = await api.me();
      setUser(data.user);
      setProfile(data.profile);
    } catch {
      localStorage.removeItem('paranoia_session');
    } finally {
      setLoading(false);
    }
  }

  async function login(email, password) {
    const data = await api.login({ email, password });
    localStorage.setItem('paranoia_session', JSON.stringify(data.session));
    setUser(data.user);
    await checkAuth();
    return data;
  }

  async function signup(email, password, name) {
    const data = await api.signup({ email, password, name });
    localStorage.setItem('paranoia_session', JSON.stringify(data.session));
    setUser(data.user);
    await checkAuth();
    return data;
  }

  async function logout() {
    try {
      await api.logout();
    } catch { /* ok */ }
    localStorage.removeItem('paranoia_session');
    setUser(null);
    setProfile(null);
  }

  async function refreshProfile() {
    try {
      const p = await api.getProfile();
      setProfile(p);
    } catch { /* ok */ }
  }

  return (
    <AuthContext.Provider value={{
      user, profile, loading,
      login, signup, logout, refreshProfile,
      isAuthenticated: !!user,
      isOnboarded: profile?.onboarding_complete
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
