// src/services/api.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import Constants from 'expo-constants';

// Permitir configurar a base pela app.json (expo extra)
const configuredApiBaseUrl = (Constants?.expoConfig as any)?.extra?.apiBaseUrl as string | undefined;
export const apiBaseUrl = configuredApiBaseUrl || 'https://chamachef-api-stg-722481930201.southamerica-east1.run.app';
export const apiUrl = `${apiBaseUrl}/api`;

export const api = axios.create({
  baseURL: apiUrl,
  // Uploads podem ser mais lentos em redes móveis; aumenta o timeout
  timeout: 60000,
  headers: {
    // Deixe o axios definir o Content-Type de acordo com o corpo (especialmente para FormData)
    Accept: 'application/json',
  },
});

// Interceptor para anexar Authorization quando disponível
api.interceptors.request.use(async (config) => {
  try {
    const token = await AsyncStorage.getItem('userToken');
    if (token) {
      config.headers = config.headers ?? {};
      (config.headers as any).Authorization = `Bearer ${token}`;
    }
  } catch {}

  // Logs desabilitados
  return config;
});

api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    return Promise.reject(error);
  }
);