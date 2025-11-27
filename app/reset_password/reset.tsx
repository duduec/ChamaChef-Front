import Octicons from '@expo/vector-icons/Octicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import {
  Animated,
  Keyboard,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import SuccessModal from '../../components/SuccessModal';
import { api } from '../../services/api';

export default function RedefinirSenhaScreen() {
  const router = useRouter();
  const { email, code, from } = useLocalSearchParams();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isPasswordInvalid, setIsPasswordInvalid] = useState(false);
  const [isConfirmInvalid, setIsConfirmInvalid] = useState(false);
  
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isConfirmPasswordVisible, setIsConfirmPasswordVisible] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [confirmPasswordFocused, setConfirmPasswordFocused] = useState(false);
  const [passwordRequirementsMessage, setPasswordRequirementsMessage] = useState('');
  
  // Animação dos botões "eye"
  const eyeScalePassword = useRef(new Animated.Value(1)).current;
  const eyeScaleConfirm = useRef(new Animated.Value(1)).current;
  const onEyePressIn = (which: 'password' | 'confirm') => {
    const target = which === 'password' ? eyeScalePassword : eyeScaleConfirm;
    Animated.spring(target, {
      toValue: 0.92,
      useNativeDriver: true,
      speed: 20,
      bounciness: 6,
    }).start();
  };
  const onEyePressOut = (which: 'password' | 'confirm') => {
    const target = which === 'password' ? eyeScalePassword : eyeScaleConfirm;
    Animated.spring(target, {
      toValue: 1,
      useNativeDriver: true,
      speed: 20,
      bounciness: 6,
    }).start();
  };
  
  // Estados para o modal com chef loader
  const [showLoadingModal, setShowLoadingModal] = useState(false);
  const [showChefLoader, setShowChefLoader] = useState(false);
  const [chefExit, setChefExit] = useState(false);
  const [checkOutcome, setCheckOutcome] = useState<'pending' | 'success' | 'error'>('pending');
  const [isLoading, setIsLoading] = useState(false);
  const chefMinTimerDoneRef = useRef(false);
  const chefTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const checkOutcomeRef = useRef<'pending' | 'success' | 'error'>('pending');
  const [errorMessage, setErrorMessage] = useState('');

  const validatePassword = (password: string) => {
    // Mínimo de 8 caracteres
    if (password.length < 8) return false;
    
    // Pelo menos 1 letra maiúscula
    if (!/[A-Z]/.test(password)) return false;
    
    // Pelo menos 1 número
    if (!/[0-9]/.test(password)) return false;
    
    // Pelo menos 1 caractere especial
    if (!/[!@#$%^&*()_+]/.test(password)) return false;
    
    return true;
  };

  const handleReset = async () => {
    setIsPasswordInvalid(false);
    setIsConfirmInvalid(false);
    setPasswordRequirementsMessage('');
    setErrorMessage('');
    let hasError = false;
    
    // Validação completa da senha
    if (!password || !validatePassword(password)) {
      setIsPasswordInvalid(true);
      hasError = true;
      setPasswordRequirementsMessage('A senha deve ter pelo menos 8 caracteres, incluindo ao menos 1 letra maiúscula, 1 número, 1 caractere especial e não pode ser igual à senha antiga.');
    }
    
    // Validação de confirmação da senha
    if (!confirmPassword || password !== confirmPassword) {
      setIsConfirmInvalid(true);
      hasError = true;
    }
    
    if (hasError) return;
    
    // Configura todos os estados do loader ANTES de mostrar o modal
    setIsLoading(true);
    setShowChefLoader(true);
    setChefExit(false);
    setCheckOutcome('pending');
    checkOutcomeRef.current = 'pending';
    
    // Limpa timer anterior se existir
    if (chefTimerRef.current) {
      clearTimeout(chefTimerRef.current);
      chefTimerRef.current = null;
    }
    chefMinTimerDoneRef.current = false;
    
    // Timer de duração mínima (1 segundo)
    chefTimerRef.current = setTimeout(() => {
      chefMinTimerDoneRef.current = true;
      if (checkOutcomeRef.current !== 'pending') {
        setChefExit(true);
      }
    }, 1000);
    
    // Mostra o modal com pequeno delay
    setTimeout(() => {
      setShowLoadingModal(true);
    }, 50);
    
    try {
      const response = await api.post('/reset-password', { email, code, newPassword: password });
      const data = response.data;
      
      if (data.success) {
        // Sinaliza sucesso
        setCheckOutcome('success');
        checkOutcomeRef.current = 'success';
        if (chefMinTimerDoneRef.current) {
          setChefExit(true);
        }
      } else {
        // Sinaliza erro
        setCheckOutcome('error');
        checkOutcomeRef.current = 'error';
        setErrorMessage(data.error || 'Não foi possível redefinir a senha.');
        if (chefMinTimerDoneRef.current) {
          setChefExit(true);
        }
      }
    } catch (err: any) {
      // Sinaliza erro
      setCheckOutcome('error');
      checkOutcomeRef.current = 'error';
      if (err.response && err.response.data && err.response.data.error) {
        setErrorMessage(err.response.data.error);
      } else {
        setErrorMessage('Erro ao redefinir senha.');
      }
      if (chefMinTimerDoneRef.current) {
        setChefExit(true);
      }
    }
  };



  return (
    <View style={styles.container}>
      <TouchableOpacity 
        style={styles.backButton} 
        onPress={() => from === 'settings' ? router.replace('/settings') : router.back()} 
        hitSlop={{ top: 16, bottom: 16, left: 16, right: 16 }}
      >
        <Octicons name="chevron-left" size={30} color="#fff" />
      </TouchableOpacity>
      
      <View style={styles.titleBackground} />
      <View style={styles.titleContainer}>
        <Text style={styles.title}>Nova senha</Text>
      </View>
      <View style={styles.headerContainer} />

      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <View style={{ flex: 1, width: '100%' }}>
      <View style={styles.formContainer}>
        <View style={styles.inputWrapper}>
          <View style={styles.passwordContainer}>
            <TextInput
              placeholder="nova senha:"
              placeholderTextColor="rgba(245, 245, 245, 0.5)"
              style={[
                styles.passwordInput, 
                passwordFocused && styles.focusedBorder,
                isPasswordInvalid && styles.errorBorder
              ]}
              value={password}
              onChangeText={text => {
                setPassword(text);
                // Limpamos avisos/erros enquanto o usuário digita
                if (passwordRequirementsMessage) setPasswordRequirementsMessage('');
                if (isPasswordInvalid) setIsPasswordInvalid(false);
              }}
              onFocus={() => setPasswordFocused(true)}
              onBlur={() => setPasswordFocused(false)}
              secureTextEntry={!isPasswordVisible}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TouchableOpacity
              onPress={() => setIsPasswordVisible(!isPasswordVisible)}
              onPressIn={() => onEyePressIn('password')}
              onPressOut={() => onEyePressOut('password')}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={isPasswordVisible ? 'Ocultar nova senha' : 'Mostrar nova senha'}
            >
              <Animated.View style={[styles.eyeBox, { transform: [{ scale: eyeScalePassword }] }]}>
                {isPasswordVisible ? (
                  <Octicons name="eye" size={20} color="#F5F5F5" />
                ) : (
                  <Octicons name="eye-closed" size={20} color="#F5F5F5" />
                )}
              </Animated.View>
            </TouchableOpacity>
          </View>
        </View>
        <View style={styles.inputWrapper}>
          <View style={styles.passwordContainer}>
            <TextInput
              placeholder="confirmar nova senha:"
              placeholderTextColor="rgba(245, 245, 245, 0.5)"
              style={[
                styles.passwordInput, 
                confirmPasswordFocused && styles.focusedBorder,
                isConfirmInvalid && styles.errorBorder
              ]}
              value={confirmPassword}
              onChangeText={text => {
                setConfirmPassword(text);
                if (isConfirmInvalid) setIsConfirmInvalid(false);
              }}
              onFocus={() => setConfirmPasswordFocused(true)}
              onBlur={() => setConfirmPasswordFocused(false)}
              secureTextEntry={!isConfirmPasswordVisible}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TouchableOpacity
              onPress={() => setIsConfirmPasswordVisible(!isConfirmPasswordVisible)}
              onPressIn={() => onEyePressIn('confirm')}
              onPressOut={() => onEyePressOut('confirm')}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={isConfirmPasswordVisible ? 'Ocultar confirmação de senha' : 'Mostrar confirmação de senha'}
            >
              <Animated.View style={[styles.eyeBox, { transform: [{ scale: eyeScaleConfirm }] }]}>
                {isConfirmPasswordVisible ? (
                  <Octicons name="eye" size={20} color="#F5F5F5" />
                ) : (
                  <Octicons name="eye-closed" size={20} color="#F5F5F5" />
                )}
              </Animated.View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Aviso de requisitos (exibido apenas ao tentar trocar senha) */}
        {passwordRequirementsMessage ? (
          <View style={styles.errorMessageRow}>
            <Octicons name="x" size={14} color="rgb(255, 65, 65)" />
            <Text style={styles.errorInlineMessage}>{passwordRequirementsMessage}</Text>
          </View>
        ) : null}
        
        {/* Exibir erro inline abaixo dos inputs quando houver */}
        {errorMessage && !showLoadingModal && (
          <View style={styles.errorMessageRow}>
            <Octicons name="x" size={14} color="rgb(255, 65, 65)" />
            <Text style={styles.errorInlineMessage}>{errorMessage}</Text>
          </View>
        )}
      </View>
      <View style={styles.bottomContainer}>
        <TouchableOpacity style={styles.button} onPress={handleReset} disabled={showLoadingModal}>
          <Text style={styles.buttonText}>Trocar senha</Text>
        </TouchableOpacity>
      </View>
      </View>
      </TouchableWithoutFeedback>

      {/* Modal com Chef Loader */}
      <SuccessModal
        visible={showLoadingModal}
        onClose={() => {}}
        title=""
        message=""
        buttonText=""
        isLoading={isLoading}
        successLogoSource={require('../../assets/images/Chef.png')}
        loaderVariant={showChefLoader ? 'chefLoader' : undefined}
        loaderShouldExit={chefExit}
        isError={checkOutcome === 'error'}
        showResultIcon={checkOutcome !== 'pending'}
        onLoaderExitComplete={() => {
          if (chefTimerRef.current) {
            clearTimeout(chefTimerRef.current);
            chefTimerRef.current = null;
          }
          setShowChefLoader(false);
          setShowLoadingModal(false);
          setIsLoading(false);
          setChefExit(false);
          chefMinTimerDoneRef.current = false;
          
          if (checkOutcome === 'success') {
            // Redireciona após sucesso
            setTimeout(() => {
              router.replace(from === 'settings' ? '/settings' : '/login');
            }, 500);
          } else if (checkOutcome === 'error') {
            // Exibe mensagem de erro inline
            setIsPasswordInvalid(true);
            setIsConfirmInvalid(true);
          }
          
          setCheckOutcome('pending');
          checkOutcomeRef.current = 'pending';
        }}
      />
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
    top: 80,
    left: 20,
    zIndex: 15,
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
  titleContainer: {
    position: 'absolute',
    top: 77,
    left: 24,
    right: 24,
    zIndex: 10,
  },
  title: {
    fontSize: 32,
    lineHeight: 36,
    fontWeight: 'bold',
    color: '#F5F5F5',
    textAlign: 'center',
  },
  headerContainer: {
    position: 'absolute',
    top: 133,
    left: 24,
    right: 24,
    height: 1,
    backgroundColor: 'rgba(245, 245, 245, 0.12)',
    zIndex: 10,
  },
  formContainer: {
    width: '100%',
    paddingTop: 160,
    alignItems: 'center',
  },
  inputWrapper: {
    width: '100%',
    alignItems: 'stretch',
    position: 'relative',
    marginBottom: 15,
  },
  eyeIcon: {
    
  },
  input: {
    width: '100%',
    backgroundColor: '#2A2A2A',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 10,
    fontSize: 16,
    color: '#F5F5F5',
    borderWidth: 1,
    borderColor: 'transparent',
    marginBottom: 1,
  },
  passwordContainer: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
  },
  passwordInput: {
    flex: 1,
    backgroundColor: '#2A2A2A',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 10,
    fontSize: 16,
    color: '#F5F5F5',
    borderWidth: 1,
    borderColor: 'transparent',
    marginRight: 4,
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
  button: {
    width: 280,
    height: 60,
    backgroundColor: '#fff',
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 78,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  buttonText: {
    color: '#000',
    fontSize: 18,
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
  validBorder: {
    borderColor: '#22c55e',
    borderWidth: 1,
  },
  errorMessageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    marginLeft: 4,
    alignSelf: 'flex-start',
  },
  errorInlineMessage: {
    color: 'rgb(255, 65, 65)',
    fontSize: 13,
    marginLeft: 6,
  },
});
