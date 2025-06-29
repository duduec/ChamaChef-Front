# 🔗 RESPONSABILIDADES DO FRONTEND — ChamaChef

Este documento lista e exemplifica as principais responsabilidades do frontend relacionadas ao fluxo de registro, validação de senha e experiência do usuário.

---

## 1. Validação de Senha em Tempo Real

Função para validar senha forte (frontend):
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
- **Responsável por:** Feedback imediato ao usuário sobre a força da senha.
- **Onde usar:** Telas de registro e login.

---

## 2. Context API para Dados de Registro

Interface e contexto para armazenar dados do formulário de registro:
```typescript
// RegisterContext.tsx (frontend)
interface RegisterData {
  email: string;
  nome: string;
  telefone: string;
  senha: string;
  confirmarSenha: string;
  // ... outros campos do fluxo de registro
}
```
- **Responsável por:** Compartilhar dados entre telas do fluxo de registro.

---

## 3. Hook de Detecção de Fluxo de Registro

Detecta se o usuário está no fluxo de registro e limpa dados ao sair:
```typescript
// useRegisterFlowDetector.tsx (frontend)
const REGISTER_SCREENS = [
  '/register/register',
  '/register/register_segunda_etapa',
  '/register/cozinheiro',
  '/register/contratante',
  '/register/estabelecimento'
];
// Use este array para detectar se está no fluxo de registro e limpar dados ao sair
```
- **Responsável por:** Garantir que dados de registro não fiquem salvos fora do fluxo.

---

## 4. Feedback Visual no Campo de Senha

Exemplo de uso de estados para feedback visual:
```javascript
style={[
  styles.passwordInput,
  passwordFocused && !isPasswordInvalid && !isPasswordWeak && styles.focusedBorder,
  (isPasswordInvalid || isPasswordWeak) && styles.errorBorder
]}
```
- **Responsável por:** UX clara, mostrando borda vermelha para senha fraca.

---

## 5. Limpeza Automática dos Dados

Use o hook de detecção para limpar o Context/AsyncStorage quando o usuário sair do fluxo de registro ou fechar o app.
- **Responsável por:** Privacidade e experiência do usuário.

---

## 📌 Observação
Essas responsabilidades são exclusivas do frontend React Native e **não devem ser implementadas na API/backend**. O backend só recebe os dados finais para validação e persistência.
