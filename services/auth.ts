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
  const response = await api.post('/register/complete', data);
  return response.data;
}