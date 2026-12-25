import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { api } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  demoLogin: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    // Check localStorage for saved session
    const savedToken = localStorage.getItem('smartgas_token');
    const savedUser = localStorage.getItem('smartgas_user');
    if (savedToken && savedUser) {
      try {
        setToken(savedToken);
        setUser(JSON.parse(savedUser));
      } catch (e) {
        localStorage.removeItem('smartgas_token');
        localStorage.removeItem('smartgas_user');
      }
    }
    setIsLoading(false);
  }, []);

  const saveSession = (tok: string, usr: User) => {
    setToken(tok);
    setUser(usr);
    localStorage.setItem('smartgas_token', tok);
    localStorage.setItem('smartgas_user', JSON.stringify(usr));
  };

  const login = async (email: string, pass: string) => {
    try {
      const res = await api.login(email, pass);
      saveSession(res.token, res.user);
    } catch (err: any) {
      // If server is not responding/offline, check if user is signing in with default demo credentials
      if (email.trim().toLowerCase() === 'admin@smartgas.com' && pass === 'admin123') {
        console.warn('Backend server offline. Entering Instant Demo session.');
        const fallbackUser: User = {
          id: 1,
          email: 'admin@smartgas.com',
          name: 'System Administrator (Demo Mode)',
          role: 'Safety Officer'
        };
        saveSession(`demo_token_${Date.now()}`, fallbackUser);
        return;
      }
      throw err;
    }
  };

  const demoLogin = async () => {
    try {
      await login('admin@smartgas.com', 'admin123');
    } catch {
      // If network/server is completely down, demo access always succeeds seamlessly
      const fallbackUser: User = {
        id: 1,
        email: 'admin@smartgas.com',
        name: 'System Administrator (Demo Mode)',
        role: 'Safety Officer'
      };
      saveSession(`demo_token_${Date.now()}`, fallbackUser);
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('smartgas_token');
    localStorage.removeItem('smartgas_user');
  };

  return (
    <AuthContext.Provider value={{ user, token, isAuthenticated: !!user, isLoading, login, demoLogin, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
