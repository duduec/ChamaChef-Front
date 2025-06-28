import AntDesign from '@expo/vector-icons/AntDesign';
import Octicons from '@expo/vector-icons/Octicons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';

export default function LoginScreen() {
  // Hooks de navegação e estado
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isEmailInvalid, setIsEmailInvalid] = useState(false);
  const [isPasswordInvalid, setIsPasswordInvalid] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);

  // Limpa os erros ao focar na tela
  useFocusEffect(
    React.useCallback(() => {
      setIsEmailInvalid(false);
      setIsPasswordInvalid(false);
    }, [])
  );

  // Handler de login
  const handleLogin = async () => {
    console.log('Tentando logar...');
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
      const response = await fetch('http://192.168.0.142:3333/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      console.log('Resposta da API:', data);
      if (!response.ok) {
        // Mostra bordas vermelhas nos inputs quando dados estão incorretos
        setIsEmailInvalid(true);
        setIsPasswordInvalid(true);
        console.error('Erro no login:', data.error || 'Falha ao fazer login');
        return;
      }
      // Remove alert de sucesso, vai direto para home
      router.replace('/home');
    } catch (err) {
      console.error('Erro ao tentar logar:', err);
      // Mostra bordas vermelhas nos inputs quando há erro de conexão
      setIsEmailInvalid(true);
      setIsPasswordInvalid(true);
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={() => router.replace('/')}> 
        <AntDesign name="left" size={30} color="#fff" />
      </TouchableOpacity>
      <Text style={styles.title}>Olá, Chef!</Text>
      <View style={styles.formContainer}>
        {/* Campo Email */}
        <View style={styles.inputWrapper}>
          <TextInput
            placeholder="email:"
            style={[
              styles.input,
              emailFocused && !isEmailInvalid && styles.focusedBorder,
              isEmailInvalid && styles.errorBorder // Erro sempre sobrepõe
            ]}
            placeholderTextColor="rgba(245, 245, 245, 0.5)"
            value={email}
            onChangeText={text => {
              setEmail(text);
              if (isEmailInvalid) setIsEmailInvalid(false);
            }}
            onFocus={() => setEmailFocused(true)}
            onBlur={() => setEmailFocused(false)}
            autoCapitalize="none"
            keyboardType="email-address"
          />
        </View>
        {/* Campo Senha */}
        <View style={[styles.passwordWrapper, { position: 'relative', justifyContent: 'center' }]}> 
          <TextInput
            style={[
              styles.passwordInput,
              passwordFocused && !isPasswordInvalid && styles.focusedBorder,
              isPasswordInvalid && styles.errorBorder // Erro sempre sobrepõe
            ]}
            placeholder="senha:"
            placeholderTextColor="rgba(245, 245, 245, 0.5)"
            value={password}
            onChangeText={text => {
              setPassword(text);
              if (isPasswordInvalid) setIsPasswordInvalid(false);
            }}
            onFocus={() => setPasswordFocused(true)}
            onBlur={() => setPasswordFocused(false)}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            selectionColor="#F5F5F5"
            importantForAutofill="yes"
            autoCorrect={false}
            autoComplete="off"
          />
          <View style={{ position: 'absolute', right: 15, top: '50%', flexDirection: 'row', alignItems: 'center', transform: [{ translateY: -12 }] }}>
            <TouchableOpacity
              onPress={() => setShowPassword(prev => !prev)}
              activeOpacity={0.7}
            >
              {showPassword ? (
                <Octicons name="eye" size={20} color="#F5F5F5" />
              ) : (
                <Octicons name="eye-closed" size={20} color="#F5F5F5" />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
      {/* Bloco esqueceu a senha logo acima do botão */}
      <View style={styles.forgotPasswordContainerRight}>
        <TouchableOpacity onPress={() => router.push('/redefinir_senha/esqueceu_senha')}>
          <Text style={[styles.forgotPasswordText, { color: 'rgba(245,245,245,0.7)', textDecorationLine: 'underline', fontWeight: 'normal' }]}>esqueceu a senha?</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.bottomContainer}>
        <TouchableOpacity style={styles.button} onPress={handleLogin}>
          <Text style={styles.buttonText}>Entrar</Text>
        </TouchableOpacity>
      </View>
      {/* Bloco de registro posicionado mais abaixo */}
      <View style={styles.registerAbsoluteContainer}>
        <View style={styles.registerContainer}>
          <Text style={[styles.registerText, { color: 'rgba(245,245,245,0.7)' }]}>não tem uma conta? </Text>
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
    top: 40,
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
    marginTop: 15,
    marginBottom: 20,
  },
  formContainer: {
    width: '100%',
    marginTop: 120,
    alignItems: 'stretch', 
  },
  inputWrapper: {
    width: '100%',
    alignItems: 'stretch',
    position: 'relative',
    marginBottom: 15,
  },
  input: {
    width: '100%', 
    backgroundColor: '#2A2A2A',
    paddingVertical: 20,
    paddingHorizontal: 16,
    borderRadius: 10,
    marginBottom: 1,
    fontSize: 16,
    color: '#F5F5F5',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  passwordWrapper: {
    width: '100%', 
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
  forgotPasswordContainerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 0, // reduz o espaço acima
    marginBottom: 10,
    width: '100%',
    justifyContent: 'flex-end',
    marginRight: 24,
  },
  forgotPasswordText: {
    color: '#F5F5F5',
    fontSize: 15,
    fontWeight: 'normal',
  },
  forgotPasswordLink: {
    color: '#E76F51',
    fontSize: 15,
    fontWeight: 'bold',
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 40, 
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  registerAbsoluteContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 35, 
    alignItems: 'center',
  },
  button: {
    width: 280,
    height: 60,
    backgroundColor: '#fff',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 38, 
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
    marginTop: 0,
  },
  registerText: {
    color: '#F5F5F5',
    fontSize: 15,
    textAlign: 'center',
    fontWeight: 'normal',
  },
  registerLink: {
    color: '#E76F51',
    fontSize: 15,
    marginLeft: 6,
    fontWeight: 'bold',
  },
  errorBorder: {
    borderColor: 'rgb(255, 65, 65)',
    borderWidth: 1,
  },
  focusedBorder: {
    borderColor: '#F5F5F5',
    borderWidth: 1,
  },
});