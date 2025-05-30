# ChamaChef — Frontend

Aplicativo mobile que conecta cozinheiros e contratantes. Permite o cadastro de usuários, criação de perfis, busca por oportunidades e interações sociais como curtidas e comentários em publicações.

Este repositório contém o código do frontend da aplicação, desenvolvido com React Native + Expo Router.

---

## Tecnologias Utilizadas

- [React Native](https://reactnative.dev/)
- [Expo](https://expo.dev/)
- [Expo Router](https://expo.github.io/router/)
- [TypeScript](https://www.typescriptlang.org/)
- [Axios](https://axios-http.com/)
- [react-native-picker-select](https://github.com/lawnstarter/react-native-picker-select)

---

## Funcionalidades Implementadas

- Tela de cadastro com escolha entre chef ou contratante
- Fluxo dividido de registro:
  - Tela 1: dados básicos do usuário
  - Tela 2: dados específicos do perfil (cargo, interesse, localização, etc.)
- Login com validação no backend
- Navegação entre telas com `expo-router`
- Integração com API (cadastro, login)
- Layout responsivo baseado no Figma

## Como Rodar o Projeto

### Pré-requisitos:
- Node.js instalado
- Expo CLI (`npm install -g expo-cli`)

### Passos:

```bash
# 1. Instale as dependências
npm install

# 2. Inicie o projeto
npx expo start