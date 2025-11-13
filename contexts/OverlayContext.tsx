import React, { createContext, useCallback, useContext, useState } from 'react';

type OverlayContextType = {
  overlayActive: boolean;
  setOverlayActive: (value: boolean) => void;
};

const OverlayContext = createContext<OverlayContextType | undefined>(undefined);

export function OverlayProvider({ children }: { children: React.ReactNode }) {
  const [overlayActive, setOverlayActiveState] = useState(false);

  const setOverlayActive = useCallback((value: boolean) => {
    setOverlayActiveState(value);
  }, []);

  return (
    <OverlayContext.Provider value={{ overlayActive, setOverlayActive }}>
      {children}
    </OverlayContext.Provider>
  );
}

export function useOverlay() {
  const ctx = useContext(OverlayContext);
  if (!ctx) throw new Error('useOverlay deve ser usado dentro de OverlayProvider');
  return ctx;
}
