import { useFocusEffect, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Alert,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

export default function LoginScreen() {
  // Hooks de navegação e estado
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isEmailInvalid, setIsEmailInvalid] = useState(false);
  const [isPasswordInvalid, setIsPasswordInvalid] = useState(false);

  // Limpa os erros ao focar na tela
  useFocusEffect(
    React.useCallback(() => {
      setIsEmailInvalid(false);
      setIsPasswordInvalid(false);
    }, [])
  );

  // Handler de login
  const handleLogin = async () => {
    let hasError = false;
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setIsEmailInvalid(true);
      hasError = true;
    } else {
      setIsEmailInvalid(false);
    }
    if (!password) {
      setIsPasswordInvalid(true);
      hasError = true;
    } else {
      setIsPasswordInvalid(false);
    }
    if (hasError) return;
    try {
      const response = await fetch('http://192.168.3.4:3333/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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
        <Image source={require('../assets/icons/Voltar.png')} style={styles.backImage} />
      </TouchableOpacity>
      <Text style={styles.title}>Olá, Chef!</Text>
      <View style={styles.formContainer}>
        {/* Campo Email */}
        <View style={styles.inputWrapper}>
          <TextInput
            placeholder="email:"
            style={[styles.input, isEmailInvalid && styles.errorBorder]}
            placeholderTextColor="rgba(245, 245, 245, 0.5)"
            value={email}
            onChangeText={text => {
              setEmail(text);
              setIsEmailInvalid(false);
            }}
            autoCapitalize="none"
            keyboardType="email-address"
            onBlur={() => setIsEmailInvalid(!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))}
          />
          {isEmailInvalid && (
            <Image source={require('../assets/icons/Erro.png')} style={[styles.errorIcon, { top: '50%', transform: [{ translateY: -12.5 }] }]} />
          )}
        </View>
        {/* Campo Senha */}
        <View style={[styles.passwordWrapper, { position: 'relative', justifyContent: 'center' }]}> 
          <TextInput
            style={[styles.passwordInput, isPasswordInvalid && styles.errorBorder]}
            placeholder="senha:"
            placeholderTextColor="rgba(245, 245, 245, 0.5)"
            value={password}
            onChangeText={text => {
              setPassword(text);
              setIsPasswordInvalid(false);
            }}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            selectionColor="#F5F5F5"
            importantForAutofill="yes"
            autoCorrect={false}
            autoComplete="off"
            onBlur={() => setIsPasswordInvalid(!password)}
          />
          <View style={{ position: 'absolute', right: 15, top: '50%', flexDirection: 'row', alignItems: 'center', transform: [{ translateY: -12 }] }}>
            {isPasswordInvalid && (
              <Image source={require('../assets/icons/Erro.png')} style={{ width: 24, height: 24, resizeMode: 'contain', tintColor: 'rgb(255, 65, 65)', marginRight: 16 }} />
            )}
            <TouchableOpacity
              onPress={() => setShowPassword(prev => !prev)}
              activeOpacity={0.7}
            >
              <Image
                source={
                  showPassword
                    ? require('../assets/icons/Olhoaberto.png')
                    : require('../assets/icons/Olhofechado.png')
                }
                style={styles.eyeIconImage}
              />
            </TouchableOpacity>
          </View>
        </View>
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
  inputWrapper: {
    width: '90%',
    alignItems: 'center',
    position: 'relative',
    marginBottom: 15,
  },
  input: {
    width: '100%',
    backgroundColor: '#2A2A2A',
    paddingVertical: 20,
    paddingHorizontal: 16,
    borderRadius: 10,
    marginBottom: 5,
    fontSize: 16,
    color: '#F5F5F5',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  passwordWrapper: {
    width: '90%',
    position: 'relative',
    marginBottom: 15,
  },
  passwordInput: {
    width: '100%',
    backgroundColor: '#2A2A2A',
    paddingVertical: 20,
    paddingHorizontal: 16,
    paddingRight: 50,
    borderRadius: 10,
    fontSize: 16,
    color: '#F5F5F5',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  eyeIcon: {
    position: 'absolute',
    right: 15,
    top: '50%',
    transform: [{ translateY: -12 }],
  },
  eyeIconImage: {
    width: 24,
    height: 24,
    resizeMode: 'contain',
    tintColor: '#F5F5F5',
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
  errorBorder: {
    borderColor: 'rgb(255, 65, 65)',
    borderWidth: 1,
  },
  errorIcon: {
    position: 'absolute',
    right: 15,
    top: '50%',
    transform: [{ translateY: -12 }],
    width: 24,
    height: 24,
    resizeMode: 'contain',
    tintColor: 'rgb(255, 65, 65)',
  },
});
