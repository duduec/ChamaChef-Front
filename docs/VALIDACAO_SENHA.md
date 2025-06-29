# 🔐 VALIDAÇÃO DE SENHA EM TEMPO REAL

## 📋 **Funcionalidade Implementada**

**Objetivo:** Validar os requisitos de senha em tempo real, mostrando borda vermelha se a senha não cumprir os critérios ANTES de tentar fazer login.

---

## 🔍 **Requisitos de Senha**

### **Critérios Obrigatórios:**
- ✅ **Mínimo 8 caracteres**
- ✅ **Pelo menos 1 letra maiúscula** (A-Z)
- ✅ **Pelo menos 1 letra minúscula** (a-z)  
- ✅ **Pelo menos 1 número** (0-9)
- ✅ **Pelo menos 1 símbolo** (!@#$%^&*(),.?":{}|<>)

---

## 🎯 **Como Funciona**

### **1. Validação em Tempo Real:**
```javascript
const validatePassword = (password) => {
  const minLength = password.length >= 8;
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
  
  return minLength && hasUpperCase && hasLowerCase && hasNumber && hasSpecialChar;
};
```

### **2. Feedback Visual:**
- **Senha fraca** → Borda vermelha no campo
- **Senha forte** → Borda normal (ou branca quando focado)

### **3. Prevenção de Login:**
- **Senha fraca** → Botão "Entrar" mostra modal de erro
- **Senha forte** → Permite fazer login e verifica no servidor

---

## 🔄 **Fluxo de Validação**

### **Digitando a Senha:**
1. ✅ Usuário digita no campo senha
2. ✅ Sistema valida em tempo real
3. ✅ Borda fica vermelha se não cumprir requisitos
4. ✅ Borda volta ao normal quando cumpre todos os requisitos

### **Tentativa de Login:**
1. ✅ Sistema verifica se senha cumpre requisitos
2. ❌ **Se não cumpre** → Modal "A senha deve ter pelo menos 8 caracteres..."
3. ✅ **Se cumpre** → Prossegue com verificação no servidor

### **Verificação no Servidor:**
1. ✅ Senha forte → Enviar para API
2. ✅ API verifica se é a senha correta para o email
3. ✅ Retorna sucesso ou "Senha incorreta"

---

## 🧪 **Cenários de Teste**

### **Teste 1: Senha Fraca**
1. **Digitar senha fraca** (ex: `123`)
2. **Verificar borda vermelha** aparece imediatamente
3. **Clicar "Entrar"**
4. **Verificar modal** "A senha deve ter pelo menos 8 caracteres..."

### **Teste 2: Senha Forte mas Incorreta**
1. **Digitar senha forte** (ex: `MinhaSenh@123`)
2. **Verificar borda normal** (não vermelha)
3. **Clicar "Entrar"**
4. **Sistema verifica no servidor**
5. **Se incorreta** → Modal "Senha incorreta. Revise a senha digitada ou redefina a sua senha."

### **Teste 3: Senha Forte e Correta**
1. **Digitar senha forte e correta**
2. **Verificar borda normal**
3. **Clicar "Entrar"**
4. **Login bem-sucedido** → Modal "Login concluído!"

---

## 💡 **Estados de Validação**

```javascript
// Estado para erro de login (senha incorreta no servidor)
const [isPasswordInvalid, setIsPasswordInvalid] = useState(false);

// Estado para senha fraca (não cumpre requisitos)
const [isPasswordWeak, setIsPasswordWeak] = useState(false);

// Borda vermelha se qualquer um dos dois for true
style={[
  styles.passwordInput,
  passwordFocused && !isPasswordInvalid && !isPasswordWeak && styles.focusedBorder,
  (isPasswordInvalid || isPasswordWeak) && styles.errorBorder
]}
```

---

## 🎨 **Comportamento Visual**

- **Campo vazio** → Borda normal
- **Digitando senha fraca** → Borda vermelha em tempo real
- **Senha cumpre requisitos** → Borda volta ao normal
- **Campo focado + senha forte** → Borda branca
- **Erro do servidor** → Borda vermelha persiste

---

## 🚀 **Benefícios**

1. **Feedback imediato** - Usuário sabe em tempo real se a senha é válida
2. **Previne tentativas desnecessárias** - Não envia senhas fracas para o servidor
3. **UX melhorada** - Orientação clara sobre requisitos
4. **Segurança** - Força senhas fortes desde o login
