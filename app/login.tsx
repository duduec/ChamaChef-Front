import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';

export default function LoginScreen() {
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Erro', 'Preencha todos os campos');
      return;
    }

    try {
      const response = await fetch('http://192.168.3.4:3333/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        Alert.alert('Erro', data.error || 'Falha ao fazer login');
        return;
      }

      Alert.alert('Sucesso', 'Login realizado!');
      router.replace('/home');
    } catch (err) {
      Alert.alert('Erro', 'Erro de conexão com o servidor');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Olá, Chef!</Text>

      <View style={styles.formContainer}>
        <TextInput
          placeholder="email"
          style={styles.input}
          placeholderTextColor="#7e7e7e"
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          placeholder="senha"
          style={styles.input}
          secureTextEntry
          placeholderTextColor="#7e7e7e"
          value={password}
          onChangeText={setPassword}
        />

        <View style={{ flexDirection: 'row' }}>
          <Text style={styles.forgotPassword}>esqueceu a senha? </Text>
          <TouchableOpacity
            onPress={() =>
              Alert.alert('Recuperar senha', 'Funcionalidade em desenvolvimento')
            }
          >
            <Text style={styles.forgotPasswordLink}>clique aqui</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.bottomContainer}>
        <TouchableOpacity style={styles.button} onPress={handleLogin}>
          <Text style={styles.buttonText}>Entrar</Text>
        </TouchableOpacity>

        <View style={styles.registerContainer}>
          <Text style={styles.registerText}>Não tem uma conta? </Text>
          <TouchableOpacity onPress={() => router.push('/register/register')}>
            <Text style={styles.registerLink}>Criar Conta</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1E1E',
    paddingHorizontal: 24,
    paddingTop: 100,
    alignItems: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 40,
  },
  formContainer: {
    width: '100%',
    marginTop: 100,
  },
  input: {
    width: '100%',
    backgroundColor: '#F2EFE9',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    marginBottom: 12,
    fontSize: 16,
    borderWidth: 1.5,
    borderColor: '#E5E5E5',
  },
  forgotPassword: {
    alignSelf: 'flex-start',
    color: '#FFFFFF',
    fontSize: 14,
  },
  forgotPasswordLink: {
    color: '#2b7a78',
    fontSize: 14,
  },
  bottomContainer: {
    marginTop: 360,
    alignItems: 'center',
  },
  button: {
    width: 280,
    height: 60,
    backgroundColor: '#E76F51',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  buttonText: {
    color: '#fffefb',
    fontSize: 18,
    fontWeight: 'bold',
  },
  registerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  registerText: {
    color: '#FFFFFF',
    fontSize: 14,
    textAlign: 'center',
  },
  registerLink: {
    color: '#2b7a78',
    fontSize: 14,
  },
});