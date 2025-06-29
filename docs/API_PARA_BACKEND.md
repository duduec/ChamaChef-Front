# 🛠️ Responsabilidades da API - Para Implementação no Backend

## 📋 **ENDPOINTS QUE DEVEM SER IMPLEMENTADOS NO BACKEND**

### 1. **Verificação de Email Duplicado**
```
POST /api/check-email
Request: { "email": "user@example.com" }
Response: { "exists": true/false }
```

### 2. **Registro Completo de Usuário**
```
POST /api/register/complete
Request: {
  "name": "João Silva",
  "email": "joao@example.com", 
  "phone": "11999999999",
  "birthDate": "1990-01-01",
  "password": "senhaSegura123",
  "role": "cozinheiro",
  "interest": "Brasileira",
  "userType": "pessoa_fisica",
  "city": "São Paulo",
  "establishmentName": "Restaurante" // opcional
}
Response: { "success": true, "user": {...}, "message": "..." }
```

### 3. **Login de Usuário**
```
POST /api/login
Request: { "email": "user@example.com", "password": "senha123" }
Response: { "success": true, "token": "jwt_token", "user": {...} }
```

### 4. **Esqueci Minha Senha - Enviar Código**
```
POST /api/forgot-password
Request: { "email": "user@example.com" }
Response: { "success": true, "message": "Código enviado" }
```

### 5. **Verificar Código de Recuperação**
```
POST /api/verify-reset-code
Request: { "email": "user@example.com", "code": "123456" }
Response: { "valid": true, "resetToken": "temp_token" }
```

### 6. **Redefinir Senha**
```
POST /api/reset-password
Request: { "resetToken": "temp_token", "newPassword": "novaSenha123" }
Response: { "success": true, "message": "Senha redefinida" }
```

## 🔒 **VALIDAÇÕES NECESSÁRIAS**

### Senha:
- Mínimo 8 caracteres
- 1 maiúscula, 1 minúscula, 1 número, 1 especial

### Email:
- Formato válido
- Único no sistema

### Código de Recuperação:
- 6 dígitos
- Válido por 15 minutos
- Rate limit: 3 tentativas/hora

## 📧 **CONFIGURAÇÃO DE EMAIL**
- Serviço de envio (SendGrid, Mailgun, SMTP)
- Template HTML profissional
- Código de 6 dígitos no email

## 🔐 **SEGURANÇA**
- Hash de senhas: bcrypt/argon2 (salt rounds: 12+)
- Rate limiting nos endpoints
- Logs de tentativas falhadas
- Tokens JWT com expiração

## 📊 **BANCO DE DADOS**

### Tabela users:
```sql
id, name, email (unique), phone, birth_date, password_hash,
role, interest, user_type, city, establishment_name,
created_at, updated_at
```

### Tabela password_resets:
```sql
id, email, code, reset_token, expires_at, used, created_at
```

---

**📖 Para especificações completas, consulte: `BACKEND_ENDPOINTS_REQUIREMENTS.md`**
