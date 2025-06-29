// services/auth.ts
import axios from 'axios';


const api = axios.create({
  baseURL: 'http://192.168.0.142:3333/api', // IP local correto
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export async function registerUser(data: {
  name: string;
  email: string;
  phone: string;
  birthDate: string;
  password: string;
  role: string;
  interest: string;
  userType: string;
  city: string;
  establishmentName?: string; // apenas se vier do front
}) {
  try {
    const response = await api.post('/register/complete', data);
    return response.data;
  } catch (error: any) {
    // Outros erros da API
    if (error.response && error.response.data && error.response.data.message) {
      throw new Error(error.response.data.message);
    }
    
    // Erro genérico
    throw error;
  }
}

export async function checkEmailExists(email: string): Promise<boolean> {
  try {
    const response = await api.post('/check-email', { email });
    return response.data.exists; // Retorna true se o email já existe, false se disponível
  } catch (error: any) {
    // Se o endpoint não existir ou houver erro, assume que o email não existe
    // para não bloquear o fluxo desnecessariamente
    return false;
  }
}