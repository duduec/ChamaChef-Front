import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

export default function RegisterStartScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [isNameInvalid, setIsNameInvalid] = useState(false);
  const [isEmailInvalid, setIsEmailInvalid] = useState(false);
  const [isPasswordInvalid, setIsPasswordInvalid] = useState(false);
  const [isConfirmPasswordInvalid, setIsConfirmPasswordInvalid] = useState(false);

  const router = useRouter();

  // Função para passar dados para a próxima etapa
  const handleAdvance = () => {
    let hasError = false;
    if (!name) { setIsNameInvalid(true); hasError = true; }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setIsEmailInvalid(true); hasError = true; }
    if (!password || password.length < 8) { setIsPasswordInvalid(true); hasError = true; }
    if (!confirmPassword || confirmPassword !== password) { setIsConfirmPasswordInvalid(true); hasError = true; }

    if (hasError) return;

    // Cria um objeto com os dados da primeira etapa
    const userData = { name, email, password };

    // Passa para a segunda etapa
    router.push('../register_segunda_etapa'); // Apenas navega para a próxima tela
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Crie a sua conta</Text>
      <ScrollView contentContainerStyle={styles.formContainer}>
        {/* Campo Nome */}
        <View style={styles.inputWrapper}>
          <TextInput
            style={[styles.input, isNameInvalid && styles.errorBorder]}
            placeholder="Nome completo"
            value={name}
            onChangeText={(text) => { setName(text); setIsNameInvalid(false); }}
            placeholderTextColor="rgba(245, 245, 245, 0.5)"
          />
        </View>

        {/* Campo Email */}
        <View style={styles.inputWrapper}>
          <TextInput
            style={[styles.input, isEmailInvalid && styles.errorBorder]}
            placeholder="Email"
            value={email}
            onChangeText={(text) => { setEmail(text); setIsEmailInvalid(false); }}
            placeholderTextColor="rgba(245, 245, 245, 0.5)"
          />
        </View>

        {/* Campo Senha */}
        <View style={styles.inputWrapper}>
          <TextInput
            style={[styles.input, isPasswordInvalid && styles.errorBorder]}
            placeholder="Senha"
            secureTextEntry
            value={password}
            onChangeText={(text) => { setPassword(text); setIsPasswordInvalid(false); }}
            placeholderTextColor="rgba(245, 245, 245, 0.5)"
          />
        </View>

        {/* Campo Confirmar Senha */}
        <View style={styles.inputWrapper}>
          <TextInput
            style={[styles.input, isConfirmPasswordInvalid && styles.errorBorder]}
            placeholder="Confirmar Senha"
            secureTextEntry
            value={confirmPassword}
            onChangeText={(text) => { setConfirmPassword(text); setIsConfirmPasswordInvalid(false); }}
            placeholderTextColor="rgba(245, 245, 245, 0.5)"
          />
        </View>
      </ScrollView>

      <TouchableOpacity style={styles.button} onPress={handleAdvance}>
        <Text style={styles.buttonText}>Avançar</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1E1E',
    paddingHorizontal: 24,
    paddingTop: 80,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#F5F5F5',
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 30,
  },
  formContainer: {
    paddingBottom: 120,
    alignItems: 'center',
  },
  inputWrapper: {
    width: '90%',
    marginBottom: 15,
  },
  input: {
    width: '100%',
    backgroundColor: '#2A2A2A',
    paddingVertical: 20,
    paddingHorizontal: 16,
    borderRadius: 10,
    fontSize: 16,
    color: '#F5F5F5',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  errorBorder: {
    borderColor: 'rgb(255, 65, 65)',
    borderWidth: 1,
  },
  button: {
    width: 280,
    height: 60,
    backgroundColor: '#fff',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  buttonText: {
    color: '#000',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
