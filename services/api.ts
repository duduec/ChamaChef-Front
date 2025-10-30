// src/services/api.ts
import axios from 'axios';

export const apiBaseUrl = 'https://chamachef-api-stg-722481930201.southamerica-east1.run.app';
export const apiUrl = `${apiBaseUrl}/api`;

export const api = axios.create({
  baseURL: apiUrl, 
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});