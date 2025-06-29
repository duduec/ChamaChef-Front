# 💾 GERENCIAMENTO DE DADOS DE REGISTRO

## 📋 **Funcionalidade Implementada**

**Objetivo:** Manter os dados do formulário de registro salvos apenas enquanto o usuário navega entre as telas de registro, limpando-os automaticamente quando sair do fluxo.

---

## 🎯 **Comportamento Esperado**

### **✅ Dados PERMANECEM quando:**
- Navegar entre telas de registro:
  - `/register/register`
  - `/register/register_segunda_etapa`
  - `/register/cozinheiro`
  - `/register/contratante`
  - `/register/estabelecimento`

### **🗑️ Dados são LIMPOS quando:**
- Ir para `/login`
- Ir para `/home` ou qualquer tela das tabs
- Ir para qualquer tela fora do fluxo de registro
- Fechar e reabrir o aplicativo
- Voltar para a tela inicial `/`

---

## 🛠️ **Implementação Técnica**

### **1. Context API para Dados Globais**
```typescript
// RegisterContext.tsx
interface RegisterData {
  email: string;
  nome: string;
  telefone: string;
  senha: string;
  confirmarSenha: string;
  // ... outros campos
}
```

### **2. Hook de Detecção de Fluxo**
```typescript
// useRegisterFlowDetector.tsx
const REGISTER_SCREENS = [
  '/register/register',
  '/register/register_segunda_etapa',
  '/register/cozinheiro',
  '/register/contratante',
  '/register/estabelecimento'
];
```

### **3. Limpeza Automática**
- Hook detecta quando usuário sai do fluxo
- Limpa dados automaticamente do AsyncStorage
- Context atualiza estados globais

---

## 🔄 **Fluxo de Funcionamento**

### **Cenário 1: Navegação Normal no Registro**
1. ✅ Usuário preenche `/register/register`
2. ✅ Dados salvos no Context + AsyncStorage
3. ✅ Navega para `/register/register_segunda_etapa`
4. ✅ Dados permanecem disponíveis
5. ✅ Continue até finalizar cadastro

### **Cenário 2: Saída do Fluxo**
1. ✅ Usuário está em `/register/register`
2. ✅ Clica para ir para `/home`
3. 🗑️ Hook detecta saída do fluxo
4. 🗑️ Dados automaticamente limpos
5. ✅ Volta para registro → formulário vazio

### **Cenário 3: Fechar App**
1. ✅ Usuário preenche dados
2. ✅ Fecha o aplicativo
3. 🗑️ App é reiniciado
4. 🗑️ Hook detecta que não está mais no fluxo
5. 🗑️ Dados limpos automaticamente

---

## 📁 **Arquivos Modificados**

### **Novos Arquivos:**
- `contexts/RegisterContext.tsx` - Context para dados globais
- `hooks/useRegisterFlowDetector.tsx` - Hook de detecção
- `app/_layout.tsx` - Provider global

### **Arquivos Atualizados:**
- `app/register/register.tsx` - Usa Context
- `app/login.tsx` - Hook de detecção
- `app/(tabs)/home.tsx` - Hook de detecção

---

## 🧪 **Como Testar**

### **Teste 1: Persistência no Fluxo**
1. **Preencher** dados em `/register/register`
2. **Navegar** para `/register/register_segunda_etapa`
3. **Voltar** para `/register/register`
4. **Verificar** que dados estão preenchidos ✅

### **Teste 2: Limpeza ao Sair**
1. **Preencher** dados em `/register/register`
2. **Ir para** `/home`
3. **Voltar** para `/register/register`
4. **Verificar** que formulário está vazio 🗑️

### **Teste 3: Limpeza ao Fechar App**
1. **Preencher** dados em registro
2. **Fechar** o aplicativo completamente
3. **Reabrir** o aplicativo
4. **Ir para** registro
5. **Verificar** que formulário está vazio 🗑️

---

## 🎯 **Benefícios**

1. **UX Melhorada** - Dados não se perdem durante o fluxo
2. **Privacidade** - Dados limpos quando sair do fluxo
3. **Automático** - Não requer ação manual do usuário
4. **Confiável** - Funciona mesmo se app for fechado
5. **Flexível** - Fácil adicionar novas telas ao fluxo

---

## 🔧 **Como Adicionar Nova Tela ao Fluxo**

Para incluir uma nova tela no fluxo de registro:

```typescript
// hooks/useRegisterFlowDetector.tsx
const REGISTER_SCREENS = [
  '/register/register',
  '/register/register_segunda_etapa',
  '/register/nova_tela_aqui', // ← Adicionar aqui
  '/register/cozinheiro',
  '/register/contratante',
  '/register/estabelecimento'
];
```

E na nova tela:
```typescript
// Na nova tela
const { isRegisterScreen } = useRegisterFlowDetector('/register/nova_tela_aqui');
```
