import Octicons from '@expo/vector-icons/Octicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import {
    Animated,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import SuccessModal from '../../components/SuccessModal';
import { api } from '../../services/api';

export default function RedefinirSenhaScreen() {
  const router = useRouter();
  const { email, code, from } = useLocalSearchParams<{ email?: string; code?: string; from?: string }>();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isPasswordInvalid, setIsPasswordInvalid] = useState(false);
  const [isConfirmInvalid, setIsConfirmInvalid] = useState(false);
  const [isPasswordValid, setIsPasswordValid] = useState(false);
  const [isConfirmPasswordValid, setIsConfirmPasswordValid] = useState(false);
  
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isConfirmPasswordVisible, setIsConfirmPasswordVisible] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [confirmPasswordFocused, setConfirmPasswordFocused] = useState(false);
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
  
  // Estados para o modal de sucesso
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showSuccessState, setShowSuccessState] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Validações derivadas para exibir checklist de requisitos
  const hasMinLength = password.length >= 8;
  const hasUppercase = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecialChar = /[!@#$%^&*()_+]/.test(password);
  const passwordsMatch = password.length > 0 && confirmPassword.length > 0 && password === confirmPassword;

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
    let hasError = false;
    
    // Validação completa da senha
    if (!password || !validatePassword(password)) {
      setIsPasswordInvalid(true);
      hasError = true;
    }
    
    // Validação de confirmação da senha
    if (!confirmPassword || password !== confirmPassword) {
      setIsConfirmInvalid(true);
      hasError = true;
    }
    
    if (hasError) return;
    
    // Mostra modal de loading
    setShowSuccessModal(true);
    setShowSuccessState(false);
    
    try {
      // Aguarda um tempo para mostrar o loading
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      const response = await api.post('/reset-password', { email, code, newPassword: password });
      const data = response.data;
      
      if (data.success) {
        // Mostra estado de sucesso por 2 segundos
        setShowSuccessState(true);
        
        setTimeout(() => {
          setShowSuccessModal(false);
          // Volta para Settings se veio de lá; caso contrário, Login
          if (from === 'settings') {
            router.replace('/settings');
          } else {
            router.replace('/login');
          }
        }, 2000);
      } else {
        // This case might not be reached if the API throws an error for non-success
        setShowSuccessModal(false);
        setErrorMessage(data.error || 'Não foi possível redefinir a senha.');
        setShowErrorModal(true);
      }
    } catch (err: any) {
      // Mostra modal de erro
      setShowSuccessModal(false);
      if (err.response && err.response.data && err.response.data.error) {
        setErrorMessage(err.response.data.error);
      } else {
        setErrorMessage('Erro ao redefinir senha.');
      }
      setShowErrorModal(true);
    }
  };

  const handleConfirmPasswordChange = (text: string) => {
    setConfirmPassword(text);
    const isPasswordValidated = validatePassword(password);
    // Verde enquanto o texto digitado for exatamente o início da senha principal
    if (text.length > 0 && password.startsWith(text)) {
      setIsConfirmInvalid(false);
      setIsConfirmPasswordValid(false); 
      if (text === password && isPasswordValidated) {
        setIsConfirmPasswordValid(true);
      }
    } else if (text.length > 0) {
      setIsConfirmInvalid(true);
      setIsConfirmPasswordValid(false);
    } else {
      setIsConfirmInvalid(false);
      setIsConfirmPasswordValid(false);
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => {
          if (from === 'settings') {
            router.replace('/settings');
          } else {
            router.replace('/login');
          }
        }}
        hitSlop={{ top: 16, bottom: 16, left: 16, right: 16 }}
      >
        <Octicons name="chevron-left" size={30} color="#fff" />
      </TouchableOpacity>
      <Text style={styles.title}>Nova senha</Text>
      <View style={styles.formContainer}>
        <View style={styles.inputWrapper}>
          <View style={styles.passwordContainer}>
            <TextInput
              placeholder="nova senha:"
              placeholderTextColor="rgba(245, 245, 245, 0.5)"
              style={[
                styles.passwordInput, 
                passwordFocused && !isPasswordInvalid && !isPasswordValid && styles.focusedBorder,
                isPasswordInvalid && styles.errorBorder, 
                isPasswordValid && styles.validBorder
              ]}
              value={password}
              onChangeText={text => {
                setPassword(text);
                const isValid = validatePassword(text);
                setIsPasswordValid(isValid);
                
                // Remove erro apenas se a senha atender a todos os requisitos
                if (isPasswordInvalid && isValid) {
                  setIsPasswordInvalid(false);
                }
                
                // Atualiza também a validação da confirmação se ela já foi preenchida
                if (confirmPassword) {
                  const isConfirmValid = text === confirmPassword && isValid;
                  setIsConfirmPasswordValid(isConfirmValid);
                  if (isConfirmInvalid && isConfirmValid) {
                    setIsConfirmInvalid(false);
                  }
                }
              }}
              onFocus={() => setPasswordFocused(true)}
              onBlur={() => setPasswordFocused(false)}
              secureTextEntry={!isPasswordVisible}
              autoCapitalize="none"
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
                confirmPasswordFocused && !isConfirmInvalid && !isConfirmPasswordValid && styles.focusedBorder,
                isConfirmInvalid && styles.errorBorder, 
                isConfirmPasswordValid && styles.validBorder
              ]}
              value={confirmPassword}
              onChangeText={handleConfirmPasswordChange}
              onFocus={() => setConfirmPasswordFocused(true)}
              onBlur={() => setConfirmPasswordFocused(false)}
              secureTextEntry={!isConfirmPasswordVisible}
              autoCapitalize="none"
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
        {/* Checklist de requisitos da senha */}
        <View style={styles.requirementsContainer}>
          <View style={styles.requirementRow}>
            <Octicons
              name={hasMinLength ? 'check' : 'x'}
              size={16}
              color={hasMinLength ? '#22c55e' : 'rgb(255, 65, 65)'}
            />
            <Text style={[styles.requirementText, hasMinLength ? styles.requirementTextMet : styles.requirementTextUnmet]}>Mínimo de 8 caracteres</Text>
          </View>
          <View style={styles.requirementRow}>
            <Octicons
              name={hasUppercase ? 'check' : 'x'}
              size={16}
              color={hasUppercase ? '#22c55e' : 'rgb(255, 65, 65)'}
            />
            <Text style={[styles.requirementText, hasUppercase ? styles.requirementTextMet : styles.requirementTextUnmet]}>Pelo menos 1 letra maiúscula</Text>
          </View>
          <View style={styles.requirementRow}>
            <Octicons
              name={hasNumber ? 'check' : 'x'}
              size={16}
              color={hasNumber ? '#22c55e' : 'rgb(255, 65, 65)'}
            />
            <Text style={[styles.requirementText, hasNumber ? styles.requirementTextMet : styles.requirementTextUnmet]}>Pelo menos 1 número</Text>
          </View>
          <View style={styles.requirementRow}>
            <Octicons
              name={passwordsMatch ? 'check' : 'x'}
              size={16}
              color={passwordsMatch ? '#22c55e' : 'rgb(255, 65, 65)'}
            />
            <Text style={[styles.requirementText, passwordsMatch ? styles.requirementTextMet : styles.requirementTextUnmet]}>As senhas devem coincidir</Text>
          </View>
          <View style={styles.requirementRow}>
            <Octicons
              name={hasSpecialChar ? 'check' : 'x'}
              size={16}
              color={hasSpecialChar ? '#22c55e' : 'rgb(255, 65, 65)'}
            />
            <Text style={[styles.requirementText, hasSpecialChar ? styles.requirementTextMet : styles.requirementTextUnmet]}>Pelo menos 1 caractere especial (!@#$%^&*()_+)</Text>
          </View>
        </View>
      </View>
      <View style={styles.bottomContainer}>
        <TouchableOpacity style={styles.button} onPress={handleReset} disabled={showSuccessModal}>
          <Text style={styles.buttonText}>{showSuccessModal ? 'Trocando...' : 'Trocar senha'}</Text>
        </TouchableOpacity>
      </View>

      

      {/* Modal de Loading/Sucesso */}
      <SuccessModal
        visible={showSuccessModal}
        onClose={() => {}}
        title={showSuccessState ? "Nova senha criada!" : "Redefinindo senha..."}
        message={
          showSuccessState
            ? "Sua senha foi redefinida com sucesso!"
            : "Aguarde enquanto processamos a sua nova senha."
        }
        buttonText=""
        isLoading={!showSuccessState}
      />

      {/* Modal de Erro */}
      <SuccessModal
        visible={showErrorModal}
        onClose={() => setShowErrorModal(false)}
        title="Atenção"
        message={errorMessage}
        buttonText="Fechar"
        isLoading={false}
        isError={true}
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
    zIndex: 1,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#F5F5F5',
    textAlign: 'center',
    marginTop: 60,
    marginBottom: 20,
  },
  formContainer: {
    width: '100%',
    marginTop: 100,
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
    borderRadius: 10,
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
  requirementsContainer: {
    width: '100%',
    marginTop: 8,
    marginBottom: 4,
    paddingHorizontal: 4,
  },
  requirementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  requirementText: {
    fontSize: 13,
    color: '#F5F5F5',
  },
  requirementTextMet: {
    opacity: 1,
  },
  requirementTextUnmet: {
    opacity: 0.7,
  },
});
