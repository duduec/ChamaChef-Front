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
              if (isEmailInvalid) setIsEmailInvalid(false);
            }}
            autoCapitalize="none"
            keyboardType="email-address"
            onBlur={() => setIsEmailInvalid(!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))}
          />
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
              if (isPasswordInvalid) setIsPasswordInvalid(false);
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
      {/* Bloco esqueceu a senha logo acima do botão */}
      <View style={styles.forgotPasswordContainer}>
        <Text style={styles.forgotPasswordText}>esqueceu a senha? </Text>
        <TouchableOpacity onPress={() => router.push('/redefinir_senha/esqueceu_senha')}>
          <Text style={styles.forgotPasswordLink}>Redefinir</Text>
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
          <Text style={styles.registerText}>não tem uma conta? </Text>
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
    alignItems: 'stretch', // Inputs ocupam toda a largura
  },
  inputWrapper: {
    width: '100%', // Wrapper ocupa toda a largura
    alignItems: 'stretch',
    position: 'relative',
    marginBottom: 15,
  },
  input: {
    width: '100%', // Input ocupa toda a largura do wrapper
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
    width: '100%', // Wrapper ocupa toda a largura
    position: 'relative',
    marginBottom: 15,
  },
  passwordInput: {
    width: '100%', // Input ocupa toda a largura do wrapper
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
  forgotPasswordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 10,
    width: '100%',
    justifyContent: 'flex-start',
    marginLeft: 24,
  },
  forgotPasswordText: {
    color: '#F5F5F5',
    fontSize: 17,
    fontWeight: 'normal',
  },
  forgotPasswordLink: {
    color: '#E76F51',
    fontSize: 17,
    fontWeight: 'bold',
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 40, // Botão de entrar fixo no rodapé
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  registerAbsoluteContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 35, // Bloco de registro bem mais abaixo
    alignItems: 'center',
  },
  button: {
    width: 280,
    height: 60,
    backgroundColor: '#fff',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 38, // Espaço maior abaixo do botão para descer o texto de criar conta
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
    fontSize: 17, // Aumentado
    textAlign: 'center',
    fontWeight: 'normal',
  },
  registerLink: {
    color: '#E76F51',
    fontSize: 17, // Aumentado
    marginLeft: 6, // Espaço entre os textos
    fontWeight: 'bold',
  },
  errorBorder: {
    borderColor: 'rgb(255, 65, 65)',
    borderWidth: 1,
  },
});