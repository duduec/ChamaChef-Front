import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';

interface RegisterData {
  // Dados da primeira etapa
  email: string;
  nome: string;
  telefone: string;
  senha: string;
  confirmarSenha: string;
  
  // Dados da segunda etapa
  endereco: string;
  cidade: string;
  estado: string;
  cep: string;
  dataNascimento: string;
  cpf: string;
  
  // Tipo de usuário
  tipoUsuario: 'cozinheiro' | 'contratante' | 'estabelecimento' | null;
  
  // Dados específicos por tipo
  especialidades?: string[];
  experiencia?: string;
  nomeEstabelecimento?: string;
  cnpj?: string;
  descricao?: string;
}

interface RegisterContextType {
  registerData: RegisterData;
  updateRegisterData: (data: Partial<RegisterData>) => Promise<void>;
  clearRegisterData: () => Promise<void>;
  loadRegisterData: () => Promise<void>;
  isLoading: boolean;
}

const initialRegisterData: RegisterData = {
  email: '',
  nome: '',
  telefone: '',
  senha: '',
  confirmarSenha: '',
  endereco: '',
  cidade: '',
  estado: '',
  cep: '',
  dataNascimento: '',
  cpf: '',
  tipoUsuario: null,
  especialidades: [],
  experiencia: '',
  nomeEstabelecimento: '',
  cnpj: '',
  descricao: '',
};

const RegisterContext = createContext<RegisterContextType>({
  registerData: initialRegisterData,
  updateRegisterData: async () => {},
  clearRegisterData: async () => {},
  loadRegisterData: async () => {},
  isLoading: false,
});

const REGISTER_DATA_KEY = '@ChamaChef:registerData';

export function RegisterProvider({ children }: { children: React.ReactNode }) {
  const [registerData, setRegisterData] = useState<RegisterData>(initialRegisterData);
  const [isLoading, setIsLoading] = useState(false);

  // Carregar dados do AsyncStorage
  const loadRegisterData = async () => {
    try {
      setIsLoading(true);
      const storedData = await AsyncStorage.getItem(REGISTER_DATA_KEY);
      if (storedData) {
        const parsedData = JSON.parse(storedData);
        setRegisterData({ ...initialRegisterData, ...parsedData });
      }
    } catch (error) {
      console.error('Erro ao carregar dados de registro:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Atualizar dados e salvar no AsyncStorage
  const updateRegisterData = async (data: Partial<RegisterData>) => {
    try {
      const newData = { ...registerData, ...data };
      setRegisterData(newData);
      await AsyncStorage.setItem(REGISTER_DATA_KEY, JSON.stringify(newData));
    } catch (error) {
      console.error('Erro ao salvar dados de registro:', error);
    }
  };

  // Limpar dados do estado e AsyncStorage
  const clearRegisterData = async () => {
    try {
      setRegisterData(initialRegisterData);
      // Remove todas as chaves relacionadas ao registro
      await AsyncStorage.multiRemove([
        REGISTER_DATA_KEY,
        'registerForm', // Dados da primeira etapa
        'registerSecondStep', // Dados da segunda etapa  
        'registerFirstStep', // Outros dados que podem existir
      ]);
    } catch (error) {
      console.error('Erro ao limpar dados de registro:', error);
    }
  };

  // Carregar dados na inicialização
  useEffect(() => {
    loadRegisterData();
  }, []);

  const value: RegisterContextType = {
    registerData,
    updateRegisterData,
    clearRegisterData,
    loadRegisterData,
    isLoading,
  };

  return (
    <RegisterContext.Provider value={value}>
      {children}
    </RegisterContext.Provider>
  );
}

export function useRegisterContext() {
  const context = useContext(RegisterContext);
  if (!context) {
    throw new Error('useRegisterContext deve ser usado dentro de RegisterProvider');
  }
  return context;
}
