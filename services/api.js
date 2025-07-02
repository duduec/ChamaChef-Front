// src/services/api.js
import axios from 'axios';

export const api = axios.create({
  baseURL: 'http://10.1.143.228:3333/api', 
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});
