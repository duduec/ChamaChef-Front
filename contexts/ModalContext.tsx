import React, { createContext, useContext, useState } from 'react';

type ModalContextType = {
  closeModal: (() => void) | null;
  setCloseModal: (fn: (() => void) | null) => void;
};

const ModalContext = createContext<ModalContextType>({
  closeModal: null,
  setCloseModal: () => {},
});

export const useModalContext = () => useContext(ModalContext);

export const ModalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [closeModal, setCloseModal] = useState<(() => void) | null>(null);

  return (
    <ModalContext.Provider value={{ closeModal, setCloseModal }}>
      {children}
    </ModalContext.Provider>
  );
};
