import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';

// Definindo o tipo do usuário com base no que a API retorna
type User = {
  id: number;
  name: string;
  email: string;
  profilePicture?: string;
  coverPicture?: string;
  userType: string;
  city?: string;
  createdAt: string;
};

type AuthContextType = {
  isGuest: boolean;
  setGuest: (v: boolean) => void;
  user: User | null;
  token: string | null;
  signIn: (user: User, token: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateUser: (user: Partial<User>) => Promise<void>;
  fetchAndUpdateUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isGuest, setIsGuest] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    async function loadAuthData() {
      const storedToken = await AsyncStorage.getItem('userToken');
      const storedUser = await AsyncStorage.getItem('user');
      if (storedToken) {
        setToken(storedToken);
        if (storedUser) {
          setUser(JSON.parse(storedUser));
        }
        // Busca os dados mais recentes do usuário ao carregar o app
        // fetchAndUpdateUser(storedToken);
      }
    }
    loadAuthData();
  }, []);

  const signIn = async (user: User, token: string) => {
    setUser(user);
    setToken(token);
    await AsyncStorage.setItem('userToken', token);
    await AsyncStorage.setItem('user', JSON.stringify(user));
    // Desabilitado temporariamente - endpoint /profile/me não existe no backend
    // await fetchAndUpdateUser(token);
  };

  const signOut = async () => {
    setUser(null);
    setToken(null);
    await AsyncStorage.removeItem('userToken');
    await AsyncStorage.removeItem('user');
  };

  const updateUser = async (updatedUserData: Partial<User>) => {
    if (user) {
      const newUser = { ...user, ...updatedUserData };
      setUser(newUser);
      await AsyncStorage.setItem('user', JSON.stringify(newUser));
    }
  };

  const fetchAndUpdateUser = async (currentToken?: string) => {
    const tokenToUse = currentToken || token;
    if (tokenToUse) {
      try {
        const { data } = await api.get('/profile/me', {
          headers: {
            Authorization: `Bearer ${tokenToUse}`,
          },
        });
        if (data) {
          setUser(currentUser => {
            const updatedUser = { ...(currentUser || {}), ...data };
            AsyncStorage.setItem('user', JSON.stringify(updatedUser));
            return updatedUser as User;
          });
        }
      } catch (error: any) {
        // Silencia erro 404 - endpoint ainda não implementado no backend
        if (error?.response?.status !== 404) {
          console.error('Failed to fetch and update user:', error);
        }
      }
    }
  };

  const value = useMemo(
    () => ({
      isGuest,
      setGuest: setIsGuest,
      user,
      token,
      signIn,
      signOut,
      updateUser,
      fetchAndUpdateUser,
    }),
    [isGuest, user, token]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
