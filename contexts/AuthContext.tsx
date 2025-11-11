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
      const storedUserType = await AsyncStorage.getItem('userType');
      if (storedToken) {
        setToken(storedToken);
        if (storedUser) {
          try {
            const parsed = JSON.parse(storedUser);
            // Se o user salvo não tiver userType mas existir em AsyncStorage separadamente, mescla
            if ((!parsed.userType || parsed.userType === undefined) && storedUserType) {
              const merged = { ...parsed, userType: storedUserType };
              setUser(merged);
              await AsyncStorage.setItem('user', JSON.stringify(merged));
              await AsyncStorage.setItem('userId', String(merged.id));
              if (merged.userType) {
                await AsyncStorage.setItem('userType', String(merged.userType));
              } else {
                await AsyncStorage.removeItem('userType');
              }
            } else {
              setUser(parsed);
              if (parsed?.id !== undefined && parsed?.id !== null) {
                await AsyncStorage.setItem('userId', String(parsed.id));
              }
              if (parsed?.userType) {
                await AsyncStorage.setItem('userType', String(parsed.userType));
              } else {
                await AsyncStorage.removeItem('userType');
              }
            }
          } catch {
            try {
              const fallbackUser = JSON.parse(storedUser);
              setUser(fallbackUser);
              if (fallbackUser?.id !== undefined && fallbackUser?.id !== null) {
                await AsyncStorage.setItem('userId', String(fallbackUser.id));
              }
              if (fallbackUser?.userType) {
                await AsyncStorage.setItem('userType', String(fallbackUser.userType));
              } else {
                await AsyncStorage.removeItem('userType');
              }
            } catch (parseError) {
              console.error('Failed to restore cached user', parseError);
            }
          }
        } else if (storedUserType) {
          // Se não houver user salvo mas existe userType separado, mantém para uso futuro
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
    await AsyncStorage.setItem('userId', String(user.id));
    if (user.userType) {
      await AsyncStorage.setItem('userType', String(user.userType));
    } else {
      await AsyncStorage.removeItem('userType');
    }
    // Desabilitado temporariamente - endpoint /profile/me nuo existe no backend
    // await fetchAndUpdateUser(token);
  };

  const signOut = async () => {
    setUser(null);
    setToken(null);
    await AsyncStorage.removeItem('userToken');
    await AsyncStorage.removeItem('user');
    await AsyncStorage.removeItem('userId');
    await AsyncStorage.removeItem('userType');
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
