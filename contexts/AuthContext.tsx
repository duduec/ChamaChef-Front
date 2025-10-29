import React, { createContext, useContext, useMemo, useState } from 'react';

type AuthContextType = {
  isGuest: boolean;
  setGuest: (v: boolean) => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isGuest, setIsGuest] = useState(false);

  const value = useMemo(
    () => ({
      isGuest,
      setGuest: setIsGuest,
    }),
    [isGuest]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
