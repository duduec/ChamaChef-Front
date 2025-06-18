// services/auth.ts
import axios from 'axios';


const api = axios.create({
  baseURL: 'http://192.168.3.4:3333/api', // ajuste para seu IP local + porta do backend
});

export async function registerUser(data: {
  name: string;
  email: string;
  phone: string;
  birthDate: string;
  password: string;
  role: string;
  interest: string;
  isFirstJob: boolean;
  isFromRS: boolean;
  userType: string;
  city: string;
  establishmentName?: string; // apenas se vier do front
}) {
  const response = await api.post('/register/complete', data);
  return response.data;
}