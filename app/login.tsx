import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Image,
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
      <TouchableOpacity style={styles.backButton} onPress={() => router.replace('/')}>
        <Image
          source={require('../assets/icons/Voltar.png')}
          style={styles.backImage}
        />
      </TouchableOpacity>

      <Text style={styles.title}>Olá, Chef!</Text>

      <View style={styles.formContainer}>
        <TextInput
          placeholder="email:"
          style={styles.input}
          placeholderTextColor="rgba(245, 245, 245, 0.5)"
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          placeholder="senha:"
          style={styles.input}
          secureTextEntry
          placeholderTextColor="rgba(245, 245, 245, 0.5)"
          value={password}
          onChangeText={setPassword}
        />
      </View>

      <TouchableOpacity onPress={() => router.push('/redefinir_senha/esqueceu_senha')}>
        <Text style={styles.forgotPassword}>esqueceu a senha?</Text>
      </TouchableOpacity>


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
    paddingTop: 50,
    alignItems: 'center',
  },
  backButton: {
    position: 'absolute',
    top: 70,
    left: 20,
    zIndex: 1,
  },
  backImage: {
    width: 30,
    height: 25,
    resizeMode: 'contain',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#F5F5F5',
    textAlign: 'center',
    marginTop: 75,
    marginBottom: 40,
  },
  formContainer: {
    width: '100%',
    marginTop: 120,
    alignItems: 'center', 
  },
  input: {
    width: '90%',
    backgroundColor: '#2A2A2A',
    paddingVertical: 20,
    paddingHorizontal: 16,
    borderRadius: 10,
    marginBottom: 15,
    fontSize: 16,
    color: '#F5F5F5',
  },
  forgotPassword: {
    color: '#F5F5F5',
    fontSize: 14,
    marginTop: 1, 
    marginRight: 180, 
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 60,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  button: {
    width: 280,
    height: 60,
    backgroundColor: '#fff',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  buttonText: {
    color: '#000',
    fontSize: 18,
    fontWeight: 'bold',
  },
  registerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  registerText: {
    color: '#F5F5F5',
    fontSize: 14,
    textAlign: 'center',
  },
  registerLink: {
    color: '#E76F51',
    fontSize: 14,
  },
});