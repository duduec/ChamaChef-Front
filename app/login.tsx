import Octicons from '@expo/vector-icons/Octicons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import {
    Animated,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import SuccessModal from '../components/SuccessModal';
import { useAuth } from '../contexts/AuthContext';
import { useRegisterFlowDetector } from '../hooks/useRegisterFlowDetector';
import { api } from '../services/api';

export default function LoginScreen() {
  // Hook para detectar saída do fluxo de registro
  const { isRegisterScreen } = useRegisterFlowDetector('/login');

  // Hooks de navegação e estado
  const router = useRouter();
  const { setGuest, signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isEmailInvalid, setIsEmailInvalid] = useState(false);
  const [isPasswordInvalid, setIsPasswordInvalid] = useState(false);
  const [isPasswordWeak, setIsPasswordWeak] = useState(false); 
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  
  // Estados para o modal de erro
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  
  // Estados para o modal de carregamento/sucesso
  const [showLoadingModal, setShowLoadingModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [userName, setUserName] = useState('');
  const [showChefLoader, setShowChefLoader] = useState(false);
  const [chefExit, setChefExit] = useState(false);
  const [chefMinTimerDone, setChefMinTimerDone] = useState(false);
  const chefTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [loginOutcome, setLoginOutcome] = useState<'pending' | 'success' | 'error'>('pending');
  const [loginErrorText, setLoginErrorText] = useState('');
  const loginOutcomeRef = useRef<'pending' | 'success' | 'error'>('pending');
  // Animação do botão "eye"
  const eyeScale = useRef(new Animated.Value(1)).current;
  const handleEyePressIn = () => {
    Animated.spring(eyeScale, {
      toValue: 0.92,
      useNativeDriver: true,
      speed: 20,
      bounciness: 6,
    }).start();
  };
  const handleEyePressOut = () => {
    Animated.spring(eyeScale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 20,
      bounciness: 6,
    }).start();
  };
  

  // Limpa os erros ao focar na tela
  useFocusEffect(
    React.useCallback(() => {
      setIsEmailInvalid(false);
      setIsPasswordInvalid(false);
      setIsPasswordWeak(false);
      setShowErrorModal(false);
      setShowLoadingModal(false);
      setShowChefLoader(false);
      setChefExit(false);
      setChefMinTimerDone(false);
      setLoginOutcome('pending');
      loginOutcomeRef.current = 'pending';
      setLoginErrorText('');
      if (chefTimerRef.current) {
        clearTimeout(chefTimerRef.current);
        chefTimerRef.current = null;
      }
    }, [])
  );

  // Handler de login
  const handleLogin = async () => {
    // Limpar estados anteriores
    setIsEmailInvalid(false);
    setIsPasswordInvalid(false);
    setIsPasswordWeak(false);
    setShowErrorModal(false);
    setErrorMessage('');
    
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
    } else if (!validatePassword(password)) {
      setIsPasswordWeak(true);
      setErrorMessage('A senha deve ter pelo menos 8 caracteres, incluindo maiúsculas, minúsculas, números e símbolos.');
      setShowErrorModal(true);
      hasError = true;
    } else {
      setIsPasswordInvalid(false);
      setIsPasswordWeak(false);
    }
    
    if (hasError) return;

    // Mostrar modal de carregamento com animação do Chef imediatamente
    setIsLoading(true);
    setLoadingMessage('');
    setShowLoadingModal(true);
    setShowChefLoader(true);
    setChefExit(false);
    setChefMinTimerDone(false);
    setLoginOutcome('pending');
    loginOutcomeRef.current = 'pending';
    setLoginErrorText('');
    if (chefTimerRef.current) clearTimeout(chefTimerRef.current);
    // Duração mínima da animação: 1000ms (conta a partir do clique em Entrar)
    chefTimerRef.current = setTimeout(() => {
      setChefMinTimerDone(true);
      if (loginOutcomeRef.current !== 'pending') {
        setChefExit(true);
      }
    }, 1000);

    try {
      const response = await api.post('/login', { email, password });
      const data = response.data;

      if (data.success && data.user && data.token) {
        await signIn(data.user, data.token);

        // Login bem-sucedido — mantém isLoading para bloquear fechamento durante a animação
        setIsLoading(true);
        setGuest(false); // garante que não está em modo visitante após login
            
        // Limpar qualquer estado de erro anterior
        setIsEmailInvalid(false);
        setIsPasswordInvalid(false);
        setShowErrorModal(false);
        setErrorMessage('');
            
        const name = data.user?.name || data.name || 'Chef';
        setUserName(name);
        setLoginOutcome('success');
        loginOutcomeRef.current = 'success';
        if (chefMinTimerDone) {
          setChefExit(true);
        }
      } else {
        const errorMessage = data.message || 'Erro de login desconhecido';
        if (errorMessage.includes('não encontrado') || errorMessage.includes('não cadastrado')) {
          setLoginErrorText('Email não cadastrado. Crie uma conta ou revise o email digitado.');
          setIsEmailInvalid(true);
        } else if (errorMessage.includes('senha incorreta') || errorMessage.includes('inválida')) {
          setLoginErrorText('Senha incorreta. Revise a senha digitada ou redefina a sua senha.');
          setIsPasswordInvalid(true);
        } else {
          setLoginErrorText(errorMessage);
          setIsEmailInvalid(true);
          setIsPasswordInvalid(true);
        }
        setLoginOutcome('error');
        loginOutcomeRef.current = 'error';
        if (chefMinTimerDone) {
          setChefExit(true);
        }
      }

    } catch (err: any) {
      if (err.response) {
        const data = err.response.data;
        if (data.error && (data.error.includes('não encontrado') || data.error.includes('não cadastrado') || data.error.includes('Email não encontrado'))) {
          setLoginErrorText('Email não cadastrado. Crie uma conta ou revise o email digitado.');
          setIsEmailInvalid(true);
        } 
        else if (data.error && (data.error.includes('senha incorreta') || data.error.includes('Senha incorreta') || data.error.includes('senha inválida') || data.error.includes('Senha inválida') || data.error.includes('senha errada'))) {
          setLoginErrorText('Senha incorreta. Revise a senha digitada ou redefina a sua senha.');
          setIsPasswordInvalid(true);
        } 
        else {
          // Outros erros genéricos
          setLoginErrorText(data.error || 'Erro no login. Verifique seus dados.');
          setIsEmailInvalid(true);
          setIsPasswordInvalid(true);
        }
      } else {
        // Erro de conexão
        setIsEmailInvalid(true);
        setIsPasswordInvalid(true);
        setLoginErrorText('Erro de conexão. Tente novamente.');
      }
      setLoginOutcome('error');
      loginOutcomeRef.current = 'error';
      if (chefMinTimerDone) {
        setChefExit(true);
      }
    }
  };

  const handleGuest = () => {
    // Inicia fluxo de visitante com animação do Chef (500ms)
    setGuest(true);
    setShowErrorModal(false);
    setErrorMessage('');
    setShowLoadingModal(true);
    setIsLoading(true);
    setLoadingMessage('');
    setShowChefLoader(true);
    setChefExit(false);
    setChefMinTimerDone(false);
    setLoginOutcome('success');
    loginOutcomeRef.current = 'success';
    if (chefTimerRef.current) {
      clearTimeout(chefTimerRef.current);
      chefTimerRef.current = null;
    }
    chefTimerRef.current = setTimeout(() => {
      setChefExit(true);
    }, 500);
  };

  // Função para validar requisitos da senha
  const validatePassword = (password: string) => {
    const minLength = password.length >= 8;
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumber = /\d/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    
    return minLength && hasUpperCase && hasLowerCase && hasNumber && hasSpecialChar;
  };

  // Função para fechar o modal de erro
  const handleCloseErrorModal = () => {
    setShowErrorModal(false);
    setErrorMessage('');
    // Mantém os estados de erro para que as bordas vermelhas permaneçam
    // isEmailInvalid, isPasswordInvalid e isPasswordWeak permanecem como estão
  };

  // Função para fechar o modal de carregamento
  const handleCloseLoadingModal = () => {
    setShowLoadingModal(false);
    setIsLoading(false);
    setLoadingMessage('');
    setUserName('');
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={() => router.replace('/')}> 
        <Octicons name="chevron-left" size={30} color="#fff" />
      </TouchableOpacity>

      <View style={styles.titleContainer}>
        <Text style={styles.title}>Olá, Chef!</Text>
      </View>

      {/* Fundo do título para evitar conteúdo passando por baixo */}
      <View style={styles.titleBackground} />

      {/* Header fixo abaixo do título */}
      <View style={styles.headerContainer} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        scrollEnabled={false}
      >
        <View style={styles.formContainer}>
        {/* Campo Email */}
        <View style={styles.inputWrapper}>
          <TextInput
            placeholder="email:"
            style={[
              styles.input,
              emailFocused && !isEmailInvalid && styles.focusedBorder,
              isEmailInvalid && styles.errorBorder 
            ]}
            placeholderTextColor="rgba(245, 245, 245, 0.5)"
            value={email}
            onChangeText={text => {
              setEmail(text);
              // Só remove o erro quando o usuário digita algo novo
              if (isEmailInvalid && text.length > 0) setIsEmailInvalid(false);
            }}
            onFocus={() => setEmailFocused(true)}
            onBlur={() => setEmailFocused(false)}
            autoCapitalize="none"
            keyboardType="email-address"
          />
        </View>
        {/* Campo Senha */}
        <View style={styles.passwordWrapper}>
          <TextInput
            style={[
              styles.passwordInput,
              passwordFocused && styles.focusedBorder,
              !passwordFocused && (isPasswordInvalid || isPasswordWeak) && styles.errorBorder,
            ]}
            placeholder="senha:"
            placeholderTextColor="rgba(245, 245, 245, 0.5)"
            value={password}
            onChangeText={text => {
              setPassword(text);
              // Validação em tempo real da força da senha
              if (text.length > 0) {
                const isValid = validatePassword(text);
                setIsPasswordWeak(!isValid);
                // Só remove erro de login se a senha estiver forte
                if (isPasswordInvalid && isValid) {
                  setIsPasswordInvalid(false);
                }
              } else {
                setIsPasswordWeak(false);
                setIsPasswordInvalid(false);
              }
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
          <TouchableOpacity
            onPress={() => setShowPassword(prev => !prev)}
            onPressIn={handleEyePressIn}
            onPressOut={handleEyePressOut}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
          >
            <Animated.View style={[styles.eyeBox, { transform: [{ scale: eyeScale }] }]}>
              {showPassword ? (
                <Octicons name="eye" size={20} color="#F5F5F5" />
              ) : (
                <Octicons name="eye-closed" size={20} color="#F5F5F5" />
              )}
            </Animated.View>
          </TouchableOpacity>
        </View>
      </View>
      {/* Bloco esqueceu a senha logo acima do botão */}
      <View style={styles.forgotPasswordContainerRight}>
        <TouchableOpacity onPress={() => router.push('/reset_password/forgot_password')}>
          <Text style={[styles.forgotPasswordText, { color: 'rgba(245,245,245,0.7)', textDecorationLine: 'underline', fontWeight: 'normal' }]}>esqueceu a senha?</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.bottomContainer}>
        <TouchableOpacity style={styles.button} onPress={handleLogin}>
          <Text style={styles.buttonText}>Entrar</Text>
        </TouchableOpacity>
      </View>
      {/* Removido: bloco 'quer um petisco? entre como visitante' */}
        {/* CTA único de registro abaixo do botão Entrar */}
        <View style={styles.registerAbsoluteContainer}>
          <TouchableOpacity onPress={() => router.push('/register/register')}>
            <Text style={styles.registerCTA}>Criar Conta</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
      
      {/* Modal de carregamento/sucesso */}
      {showLoadingModal && !showErrorModal && (
        <SuccessModal
          visible={showLoadingModal}
          onClose={handleCloseLoadingModal}
          title={showChefLoader ? '' : (isLoading ? "Verificando..." : "")}
          message={showChefLoader ? '' : loadingMessage}
          isLoading={isLoading}
          messageBold={false}
          messageLarge={false}
          successVariant={!isLoading && !showChefLoader ? 'messageCheckLogo' : undefined}
          successLogoSource={require('../assets/images/Chef.png')}
          loaderVariant={showChefLoader ? 'chefLoader' : undefined}
          loaderShouldExit={chefExit}
          onLoaderExitComplete={() => {
            if (chefTimerRef.current) {
              clearTimeout(chefTimerRef.current);
              chefTimerRef.current = null;
            }
            setShowChefLoader(false);
            setShowLoadingModal(false);
            setIsLoading(false);
            setLoadingMessage('');
            setChefExit(false);
            const outcome = loginOutcome;
            setLoginOutcome('pending');
            if (outcome === 'success') {
              setUserName('');
              router.replace('/(tabs)/home');
            } else {
              setErrorMessage(loginErrorText || 'Erro no login. Verifique seus dados.');
              setShowErrorModal(true);
              // Fecha automaticamente após 2 segundos
              setTimeout(() => {
                setShowErrorModal(false);
                setErrorMessage('');
              }, 2000);
            }
          }}
        />
      )}
      
      {/* Modal de erro - apenas X vermelho sem fundo */}
      {showErrorModal && !showLoadingModal && (
        <SuccessModal
          visible={showErrorModal}
          onClose={handleCloseErrorModal}
          title=""
          message=""
          buttonText=""
          isError={true}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1E1E',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 0,
    alignItems: 'center',
    minHeight: '100%',
  },
  backButton: {
    position: 'absolute',
    top: 80,
    left: 20,
    zIndex: 15,
  },
  titleContainer: {
    position: 'absolute',
    top: 77,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#F5F5F5',
    textAlign: 'center',
    lineHeight: 36,
  },
  titleBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 134,
    backgroundColor: '#1E1E1E',
    zIndex: 5,
  },
  headerContainer: {
    position: 'absolute',
    top: 133,
    left: 24,
    right: 24,
    height: 1,
    backgroundColor: 'rgba(245,245,245,0.12)',
    zIndex: 10,
  },
  formContainer: {
    width: '100%',
    marginTop: 0,
    paddingTop: 200,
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
    paddingVertical: 16,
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
    marginBottom: 15,
    flexDirection: 'row',
    alignItems: 'center',
  },
  passwordInput: {
    flex: 1,
    backgroundColor: '#2A2A2A',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 10,
    marginRight: 4,
    fontSize: 16,
    color: '#F5F5F5',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  eyeBox: {
    backgroundColor: '#2A2A2A',
    paddingHorizontal: 16,
    paddingVertical: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 0,
    borderColor: 'transparent',
  },

  forgotPasswordContainerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 0,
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
    bottom: 84, 
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  guestContainer: {
    position: 'absolute',
    bottom: 80,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  registerAbsoluteContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 52, 
    alignItems: 'center',
  },
  registerCTA: {
    color: 'rgba(245,245,245,0.7)',
    fontSize: 16,
    fontWeight: 'normal',
    textAlign: 'center',
    textDecorationLine: 'underline',
  },
  button: {
    width: 280,
    height: 60,
    backgroundColor: '#fff',
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6, 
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