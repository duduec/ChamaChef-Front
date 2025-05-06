// src/services/api.js
import axios from 'axios';

export const api = axios.create({
  baseURL: 'http://192.168.3.4:3000/auth', // ou http://10.0.2.2:3000 se for emulador Android
});
