import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';

// Definindo o tipo do usuário com base no que a API retorna
type User = {
  id: number;
  name: string;
  email: string;
  establishmentName?: string | null;
  profilePicture?: string;
  coverPicture?: string;
  userType: string;
  city?: string;
  role?: string | null;
  interest?: string | null;
  createdAt: string;
};

export type AuthUser = User;

type AuthContextType = {
  isGuest: boolean;
  setGuest: (v: boolean) => void;
  user: User | null;
  token: string | null;
  signIn: (user: User, token: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateUser: (user: Partial<User>) => Promise<void>;
  fetchAndUpdateUser: (
    tokenOverride?: string | null,
    userIdOverride?: number | string | null,
    baseUserOverride?: Partial<User> | null
  ) => Promise<User | null>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isGuest, setIsGuest] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);

  const persistUserState = async (nextUser: User) => {
    setUser(nextUser);
    await AsyncStorage.setItem('user', JSON.stringify(nextUser));
    await AsyncStorage.setItem('userId', String(nextUser.id));
    if (nextUser.userType) {
      await AsyncStorage.setItem('userType', String(nextUser.userType));
    } else {
      await AsyncStorage.removeItem('userType');
    }
  };

  useEffect(() => {
    async function loadAuthData() {
      const storedToken = await AsyncStorage.getItem('userToken');
      const storedUser = await AsyncStorage.getItem('user');
      const storedUserType = await AsyncStorage.getItem('userType');
      const storedUserId = await AsyncStorage.getItem('userId');
      let parsedUser: User | null = null;

      if (storedToken) {
        setToken(storedToken);
      }

      if (storedUser) {
        try {
          const parsed = JSON.parse(storedUser);
          parsedUser = parsed;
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
            parsedUser = fallbackUser;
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
            // Erro silencioso ao restaurar usuário em cache
          }
        }
      } else if (storedUserType) {
        // Se não houver user salvo mas existe userType separado, mantém para uso futuro
      }

      if (storedToken) {
        const idToFetch = parsedUser?.id ?? (storedUserId ? Number(storedUserId) : null);
        if (idToFetch) {
          await fetchAndUpdateUser(storedToken, idToFetch);
        }
      }
    }
    loadAuthData();
  }, []);

  const signIn = async (newUser: User, newToken: string) => {
    setToken(newToken);
    await AsyncStorage.setItem('userToken', newToken);
    await persistUserState(newUser);
    const refreshedUser = await fetchAndUpdateUser(newToken, newUser.id, newUser);
    if (!refreshedUser) {
      await persistUserState(newUser);
    }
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
      const newUser = { ...user, ...updatedUserData } as User;
      await persistUserState(newUser);
    }
  };

  const fetchAndUpdateUser = async (
    currentToken?: string | null,
    userIdOverride?: number | string | null,
    baseUserOverride?: Partial<User> | null
  ) => {
    const tokenToUse = currentToken || token;
    const idFromState = userIdOverride ?? user?.id;
    if (!tokenToUse || !idFromState) {
      return null;
    }

    const numericId = typeof idFromState === 'string' ? Number(idFromState) : idFromState;
    if (!numericId || Number.isNaN(numericId)) {
      return null;
    }

    try {
      const { data } = await api.get(`/users/${numericId}`, {
        headers: {
          Authorization: `Bearer ${tokenToUse}`,
        },
      });
      if (data) {
        const base = baseUserOverride || user || {};
        const updatedUser = { ...base, ...data } as User;
        await persistUserState(updatedUser);
        return updatedUser;
      }
    } catch (error: any) {
      // Erro silencioso ao buscar e atualizar usuário (endpoint pode não existir ainda)
    }
    return null;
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
