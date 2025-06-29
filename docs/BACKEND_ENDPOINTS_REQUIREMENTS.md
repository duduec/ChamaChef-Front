# 🛠️ Responsabilidades da API - ChamaChef Backend

Este documento lista todas as funcionalidades que devem ser implementadas no backend para o funcionamento completo do aplicativo ChamaChef.

## 📋 **ENDPOINTS NECESSÁRIOS**

### 1. **Verificação de Email Duplicado**
**Endpoint:** `POST /api/check-email`

**Descrição:** Verifica se um email já está cadastrado no sistema

**Request Body:**
```json
{
  "email": "user@example.com"
}
```

**Response:**
```json
{
  "exists": true,  // true se email já existe, false se disponível
  "message": "Email já cadastrado" // opcional
}
```

**Status Codes:**
- 200: Verificação realizada com sucesso
- 400: Email inválido
- 500: Erro interno

---

### 2. **Registro Completo de Usuário**
**Endpoint:** `POST /api/register/complete`

**Descrição:** Cria um novo usuário no sistema

**Request Body:**
```json
{
  "name": "João Silva",
  "email": "joao@example.com",
  "phone": "11999999999",
  "birthDate": "1990-01-01",
  "password": "senhaSegura123",
  "role": "cozinheiro", // ou "contratante"
  "interest": "Brasileira", // categoria de interesse
  "userType": "pessoa_fisica", // ou "estabelecimento"
  "city": "São Paulo",
  "establishmentName": "Restaurante do João" // apenas se userType = "estabelecimento"
}
```

**Response Success:**
```json
{
  "success": true,
  "message": "Usuário criado com sucesso",
  "user": {
    "id": 123,
    "email": "joao@example.com",
    "name": "João Silva"
  }
}
```

**Response Error:**
```json
{
  "success": false,
  "message": "Email já cadastrado" // ou outra mensagem de erro
}
```

**Status Codes:**
- 201: Usuário criado com sucesso
- 400: Dados inválidos
- 409: Email já cadastrado
- 500: Erro interno

---

### 3. **Login de Usuário**
**Endpoint:** `POST /api/login`

**Descrição:** Autentica um usuário no sistema

**Request Body:**
```json
{
  "email": "joao@example.com",
  "password": "senhaSegura123"
}
```

**Response Success:**
```json
{
  "success": true,
  "token": "jwt_token_aqui",
  "user": {
    "id": 123,
    "email": "joao@example.com",
    "name": "João Silva",
    "role": "cozinheiro"
  }
}
```

**Response Error:**
```json
{
  "success": false,
  "message": "Email ou senha incorretos"
}
```

**Status Codes:**
- 200: Login realizado com sucesso
- 401: Credenciais inválidas
- 400: Dados inválidos
- 500: Erro interno

---

### 4. **Esqueci Minha Senha - Solicitar Código**
**Endpoint:** `POST /api/forgot-password`

**Descrição:** Envia código de recuperação de senha por email

**Request Body:**
```json
{
  "email": "joao@example.com"
}
```

**Response Success:**
```json
{
  "success": true,
  "message": "Código enviado para o email"
}
```

**Response Error:**
```json
{
  "success": false,
  "message": "Email não encontrado"
}
```

**Status Codes:**
- 200: Código enviado com sucesso
- 404: Email não encontrado
- 429: Muitas tentativas (rate limit)
- 500: Erro interno

---

### 5. **Verificar Código de Recuperação**
**Endpoint:** `POST /api/verify-reset-code`

**Descrição:** Verifica se o código de recuperação está correto

**Request Body:**
```json
{
  "email": "joao@example.com",
  "code": "123456"
}
```

**Response Success:**
```json
{
  "success": true,
  "message": "Código válido",
  "resetToken": "token_temporario_para_redefinir_senha"
}
```

**Response Error:**
```json
{
  "success": false,
  "message": "Código inválido ou expirado"
}
```

**Status Codes:**
- 200: Código válido
- 400: Código inválido ou expirado
- 404: Email não encontrado
- 500: Erro interno

---

### 6. **Redefinir Senha**
**Endpoint:** `POST /api/reset-password`

**Descrição:** Define uma nova senha usando o token de recuperação

**Request Body:**
```json
{
  "resetToken": "token_temporario_para_redefinir_senha",
  "newPassword": "novaSenhaSegura123"
}
```

**Response Success:**
```json
{
  "success": true,
  "message": "Senha redefinida com sucesso"
}
```

**Response Error:**
```json
{
  "success": false,
  "message": "Token inválido ou expirado"
}
```

**Status Codes:**
- 200: Senha redefinida com sucesso
- 400: Token inválido ou senha fraca
- 401: Token expirado
- 500: Erro interno

---

## 🔒 **REGRAS DE NEGÓCIO**

### Validações de Senha:
- Mínimo 8 caracteres
- Pelo menos 1 letra maiúscula
- Pelo menos 1 letra minúscula
- Pelo menos 1 número
- Pelo menos 1 caractere especial

### Validações de Email:
- Formato válido de email
- Único no sistema (não permitir duplicatas)

### Código de Recuperação:
- 6 dígitos numéricos
- Válido por 15 minutos
- Apenas 1 código ativo por email
- Rate limit: máximo 3 tentativas por hora por email

### Token de Reset:
- Válido por 30 minutos
- Uso único (invalidar após usar)
- Vinculado ao email específico

---

## 📧 **CONFIGURAÇÃO DE EMAIL**

O backend deve ser configurado para enviar emails de recuperação de senha. Sugestões:
- Usar serviços como SendGrid, Mailgun, ou SMTP
- Template HTML profissional para o email
- Incluir código de 6 dígitos no email
- Incluir tempo de expiração no email

---

## 🔐 **SEGURANÇA**

### Hash de Senhas:
- Usar bcrypt ou argon2 para hash das senhas
- Salt rounds: mínimo 12

### Rate Limiting:
- Login: máximo 5 tentativas por 15 minutos por IP
- Forgot Password: máximo 3 tentativas por hora por email
- Verify Code: máximo 5 tentativas por código

### Logs:
- Logar tentativas de login falhadas
- Logar uso de códigos de recuperação
- Logar criação de usuários

---

## 📊 **BANCO DE DADOS**

### Tabela Users:
```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  phone VARCHAR(20),
  birth_date DATE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL, -- 'cozinheiro' ou 'contratante'
  interest VARCHAR(100),
  user_type VARCHAR(50) NOT NULL, -- 'pessoa_fisica' ou 'estabelecimento'
  city VARCHAR(100),
  establishment_name VARCHAR(255), -- apenas para estabelecimentos
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### Tabela Password Reset:
```sql
CREATE TABLE password_resets (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) NOT NULL,
  code VARCHAR(6) NOT NULL,
  reset_token VARCHAR(255),
  expires_at TIMESTAMP NOT NULL,
  used BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);
```

---

## ✅ **CHECKLIST DE IMPLEMENTAÇÃO**

- [ ] Endpoint `/api/check-email` implementado
- [ ] Endpoint `/api/register/complete` implementado
- [ ] Endpoint `/api/login` implementado
- [ ] Endpoint `/api/forgot-password` implementado
- [ ] Endpoint `/api/verify-reset-code` implementado
- [ ] Endpoint `/api/reset-password` implementado
- [ ] Validações de senha implementadas
- [ ] Hash de senhas configurado
- [ ] Envio de emails configurado
- [ ] Rate limiting implementado
- [ ] Banco de dados configurado
- [ ] Logs de segurança implementados
- [ ] Testes dos endpoints criados

---

## 🚀 **PRÓXIMOS PASSOS**

1. Implementar todos os endpoints listados
2. Configurar envio de emails
3. Implementar validações e segurança
4. Testar integração com o frontend
5. Deploy do backend

---

**Observação:** O frontend já está configurado para consumir esses endpoints. Após a implementação no backend, apenas ajustar as URLs base nos arquivos:
- `services/api.js`
- `services/auth.ts`
- Telas de login e recuperação de senha
