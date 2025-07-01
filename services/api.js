// src/services/api.js
import axios from 'axios';

export const api = axios.create({
  baseURL: 'http://192.168.0.142:3333/api', 
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});
