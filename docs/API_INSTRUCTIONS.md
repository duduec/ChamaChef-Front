# 📋 FRONTEND API INTEGRATION

## 🎯 **OBSERVAÇÃO IMPORTANTE**
Este arquivo documenta apenas a integração do frontend com a API. 

**Para implementar os endpoints no backend, consulte o arquivo:**
`BACKEND_ENDPOINTS_REQUIREMENTS.md`

---

## 🔗 **CONFIGURAÇÃO DA API NO FRONTEND**

O frontend está configurado para consumir a API através dos seguintes arquivos:

### `services/api.js`
```javascript
import axios from 'axios';

export const api = axios.create({
  baseURL: 'https://chamachef-api-stg-722481930201.southamerica-east1.run.app/api', // Ajustar para URL de produção
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});
```

### `services/auth.ts`
Contém as funções para:
- `registerUser()` - Registrar usuário
- `checkEmailExists()` - Verificar email duplicado

---

## � **INTEGRAÇÃO ATUAL**

### Verificação de Email Duplicado
- **Arquivo:** `app/register/register.tsx`
- **Função:** `checkEmailExists()` do `services/auth.ts`
- **Endpoint:** `POST /api/check-email`

### Registro de Usuário
- **Arquivos:** Todas as telas de registro
- **Função:** `registerUser()` do `services/auth.ts`
- **Endpoint:** `POST /api/register/complete`

### Login
- **Arquivo:** `app/login.tsx`
- **Endpoint:** `POST /api/login`

### Recuperação de Senha
- **Arquivos:** `app/redefinir_senha/`
- **Endpoints:** 
  - `POST /api/forgot-password`
  - `POST /api/verify-reset-code`
  - `POST /api/reset-password`

---

## ⚙️ **CONFIGURAÇÃO PARA PRODUÇÃO**

1. Alterar `baseURL` nos arquivos de configuração da API
2. Implementar interceptors para tokens JWT (se necessário)
3. Configurar tratamento de erros global
4. Implementar retry logic para requisições falhas

---

## 📖 **DOCUMENTAÇÃO COMPLETA**

Para detalhes completos sobre endpoints, validações e implementação do backend, consulte:
**`BACKEND_ENDPOINTS_REQUIREMENTS.md`**
