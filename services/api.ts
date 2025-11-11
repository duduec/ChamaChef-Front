// src/services/api.ts
import axios from 'axios';
import Constants from 'expo-constants';

// Permitir configurar a base pela app.json (expo extra)
const configuredApiBaseUrl = (Constants?.expoConfig as any)?.extra?.apiBaseUrl as string | undefined;
export const apiBaseUrl = configuredApiBaseUrl || 'https://chamachef-api-stg-722481930201.southamerica-east1.run.app';
export const apiUrl = `${apiBaseUrl}/api`;

export const api = axios.create({
  baseURL: apiUrl, 
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});