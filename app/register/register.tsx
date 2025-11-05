import Octicons from '@expo/vector-icons/Octicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import SuccessModal from '../../components/SuccessModal';
import { useRegisterContext } from '../../contexts/RegisterContext';
import { useRegisterFlowDetector } from '../../hooks/useRegisterFlowDetector';
import { checkEmailExists } from '../../services/auth';

export default function RegisterStartScreen() {
  const { registerData, updateRegisterData } = useRegisterContext();
  const { isRegisterScreen } = useRegisterFlowDetector('/register/register');
  
  // Estados dos campos - inicializados com dados do contexto
  const [name, setName] = useState(registerData.nome);
  const [email, setEmail] = useState(registerData.email);
  const [password, setPassword] = useState(registerData.senha);
  const [confirmPassword, setConfirmPassword] = useState(registerData.confirmarSenha);

  // Estados de validação
  const [isNameInvalid, setIsNameInvalid] = useState(false);
  const [isEmailInvalid, setIsEmailInvalid] = useState(false);
  const [isPasswordInvalid, setIsPasswordInvalid] = useState(false);
  const [isConfirmPasswordInvalid, setIsConfirmPasswordInvalid] = useState(false);
  const [isEmailAlreadyRegistered, setIsEmailAlreadyRegistered] = useState(false);
  const [emailWasModified, setEmailWasModified] = useState(false);
  const [forceUpdate, setForceUpdate] = useState(0); // Para forçar re-render

  // Estados de validação positiva (bordas verdes)
  const [isNameValid, setIsNameValid] = useState(false);
  const [isEmailValid, setIsEmailValid] = useState(false);
  const [isPasswordValid, setIsPasswordValid] = useState(false);
  const [isConfirmPasswordValid, setIsConfirmPasswordValid] = useState(false);

  // Estados de foco
  const [nameFocused, setNameFocused] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [confirmPasswordFocused, setConfirmPasswordFocused] = useState(false);

  // Estados de visibilidade e modal
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isConfirmPasswordVisible, setIsConfirmPasswordVisible] = useState(false);
  const [isCheckingEmail, setIsCheckingEmail] = useState(false);
  const [showEmailExistsModal, setShowEmailExistsModal] = useState(false);

  // Animações dos botões "eye"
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

  const router = useRouter();
  const params = useLocalSearchParams();

  // Função de validação de senha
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

  // Requisitos derivados para checklist visual (abaixo de confirmar senha)
  const hasMinLength = password.length >= 8;
  const hasUppercase = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecialChar = /[!@#$%^&*()_+]/.test(password);
  const passwordsMatch = password.length > 0 && confirmPassword.length > 0 && password === confirmPassword;

  // Função de validação de email
  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  // Função de validação de nome
  const validateName = (name: string) => {
    return name.trim().length >= 2;
  };

  // Função para determinar o estilo da borda do email
  const getEmailBorderStyle = () => {
    // 1. Se já cadastrado (detectado pela API) -> vermelho (PRIORIDADE ALTA)
    if (isEmailAlreadyRegistered && !emailWasModified) {
      return styles.errorBorder;
    }
    
    // 2. Se focado -> borda de foco
    if (emailFocused) {
      return styles.focusedBorder;
    }
    
    // 3. Se válido e não focado -> verde
    if (isEmailValid && !isEmailAlreadyRegistered) {
      return styles.validBorder;
    }
    
    // 4. Se inválido -> vermelho  
    if (isEmailInvalid) {
      return styles.errorBorder;
    }
    
    // 5. Padrão - sem borda especial
    return null;
  };

  // Carregar dados salvos ao montar a tela
  useEffect(() => {
    const loadFormData = async () => {
      try {
        const savedData = await AsyncStorage.getItem('registerForm');
        if (savedData) {
          const { name, email, password, confirmPassword } = JSON.parse(savedData);
          setName(name || '');
          setEmail(email || '');
          setPassword(password || '');
          setConfirmPassword(confirmPassword || '');
          
          // Atualizar estados de validação
          if (name) setIsNameValid(validateName(name));
          if (email) setIsEmailValid(validateEmail(email));
          if (password) setIsPasswordValid(validatePassword(password));
          if (confirmPassword && password) {
            setIsConfirmPasswordValid(confirmPassword === password && validatePassword(password));
          }
        }
      } catch (e) {}
    };
    loadFormData();
  }, []);

  // Salvar dados do formulário no contexto
  const saveFormData = async () => {
    try {
      await updateRegisterData({
        nome: name,
        email: email,
        senha: password,
        confirmarSenha: confirmPassword
      });
    } catch (e) {
      console.error('Erro ao salvar dados no contexto:', e);
    }
  };

  // Função para tratar quando o usuário quer corrigir o email
  const handleCorrectEmail = () => {
    setShowEmailExistsModal(false);
    // Manter o estado para mostrar borda vermelha no input
    setIsEmailAlreadyRegistered(true);
    setEmailWasModified(false);
  };

  // Função para ir para login quando o usuário quer fazer login
  const handleGoToLogin = async () => {
    setShowEmailExistsModal(false);
    // Limpa todos os dados de registro antes de sair
    try {
      await updateRegisterData({
        nome: '',
        email: '',
        senha: '',
        confirmarSenha: ''
      });
      await AsyncStorage.multiRemove(['registerForm', 'registerSecondStep', 'registerFirstStep']);
    } catch (e) {
      // Erro silencioso ao limpar dados
    }
    router.replace('/login');
  };

  // Validação dos campos e navegação
  const validateFields = async () => {
    let hasError = false;
    
    // Validação do nome
    if (!name || !validateName(name)) { 
      setIsNameInvalid(true); 
      hasError = true; 
    } else { 
      setIsNameInvalid(false); 
    }
    
    // Validação do email
    if (!email || !validateEmail(email)) { 
      setIsEmailInvalid(true); 
      hasError = true; 
    } else { 
      setIsEmailInvalid(false); 
    }
    
    // Validação da senha
    if (!password || !validatePassword(password)) {
      setIsPasswordInvalid(true); 
      hasError = true;
    } else {
      setIsPasswordInvalid(false);
    }
    
    // Validação da confirmação da senha
    if (!confirmPassword || confirmPassword !== password || !validatePassword(password)) {
      setIsConfirmPasswordInvalid(true); 
      hasError = true;
    } else {
      setIsConfirmPasswordInvalid(false);
    }
    
    if (hasError) return;

    // Verificar se o email já está em uso via API
    if (email && validateEmail(email)) {
      setIsCheckingEmail(true);
      try {
        const emailExists = await checkEmailExists(email);
        if (emailExists) {
          setIsEmailAlreadyRegistered(true);
          setEmailWasModified(false);
          setShowEmailExistsModal(true);
          setIsCheckingEmail(false);
          return; // Bloqueia o avanço
        }
      } catch (error) {
        console.warn('Erro ao verificar email:', error);
        // Em caso de erro na verificação, permite continuar
      }
      setIsCheckingEmail(false);
    }
    
    await saveFormData();
    router.push({ pathname: '/register/register_second_step', params: { name, email, password } });
  };

  // Sincronizar dados com o contexto quando a tela for focada
  useFocusEffect(
    useCallback(() => {
      // Carregar dados do contexto nos estados locais
      setName(registerData.nome);
      setEmail(registerData.email);
      setPassword(registerData.senha);
      setConfirmPassword(registerData.confirmarSenha);
      
      // Atualizar estados de validação
      if (registerData.nome) setIsNameValid(validateName(registerData.nome));
      if (registerData.email) setIsEmailValid(validateEmail(registerData.email));
      if (registerData.senha) setIsPasswordValid(validatePassword(registerData.senha));
      if (registerData.confirmarSenha && registerData.senha) {
        setIsConfirmPasswordValid(registerData.confirmarSenha === registerData.senha && validatePassword(registerData.senha));
      }
    }, [registerData])
  );

  return (
    <View style={styles.container}>
      {/* Botão de voltar */}
      <TouchableOpacity style={styles.backButton} onPress={async () => {
        // Limpa todos os dados de registro antes de sair
        try {
          await updateRegisterData({
            nome: '',
            email: '',
            senha: '',
            confirmarSenha: ''
          });
          await AsyncStorage.multiRemove(['registerForm', 'registerSecondStep', 'registerFirstStep']);
        } catch (e) {
          // Erro silencioso ao limpar dados
        }
        router.replace('/login');
      }}>
        <Octicons name="chevron-left" size={30} color="#fff" />
      </TouchableOpacity>

      <Text style={styles.title}>Crie a sua conta</Text>

      <ScrollView contentContainerStyle={styles.formContainer} showsVerticalScrollIndicator={false}>
        {/* Nome */}
        <View style={styles.inputWrapper}>
          <TextInput
            style={[
              styles.input,
              isNameInvalid && styles.errorBorder,
              nameFocused && !isNameInvalid && !isNameValid && styles.focusedBorder,
              isNameValid && styles.validBorder
            ]}
            placeholder="nome completo:"
            value={name}
            onChangeText={text => {
              // Remove caracteres não permitidos e capitaliza a primeira letra de cada palavra
              const cleanText = text.replace(/[^A-Za-zÀ-ÿ\s]/g, '');
              const capitalizedText = cleanText.replace(/\b\w/g, char => char.toUpperCase());
              setName(capitalizedText);
              
              const isValid = validateName(capitalizedText);
              setIsNameValid(isValid);
              
              if (isNameInvalid && isValid) setIsNameInvalid(false);
            }}
            onFocus={() => setNameFocused(true)}
            onBlur={() => setNameFocused(false)}
            placeholderTextColor="rgba(245, 245, 245, 0.5)"
            autoCorrect={false}
          />
        </View>

        {/* Email */}
        <View style={styles.inputWrapper}>
          <TextInput
            style={[
              styles.input,
              getEmailBorderStyle()
            ]}
            placeholder="email:"
            value={email}
            onChangeText={text => {
              setEmail(text);
              const isValid = validateEmail(text);
              setIsEmailValid(isValid);
              
              // Resetar erro de formato se o email ficar válido
              if (isEmailInvalid && isValid) {
                setIsEmailInvalid(false);
              }
              
              // Resetar erro de email já cadastrado quando o usuário modificar
              if (isEmailAlreadyRegistered) {
                setIsEmailAlreadyRegistered(false);
                setEmailWasModified(true);
              }
            }}
            onFocus={() => {
              setEmailFocused(true);
            }}
            onBlur={() => setEmailFocused(false)}
            placeholderTextColor="rgba(245, 245, 245, 0.5)"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>

        {/* Senha */}
        <View style={styles.inputWrapper}>
          <View style={styles.passwordContainer}>
            <TextInput
              style={[
                styles.passwordInput,
                isPasswordInvalid && styles.errorBorder,
                passwordFocused && !isPasswordInvalid && !isPasswordValid && styles.focusedBorder,
                isPasswordValid && styles.validBorder
              ]}
              placeholder="senha:"
              secureTextEntry={!isPasswordVisible}
              value={password}
              onChangeText={text => {
                setPassword(text);
                
                const isValid = validatePassword(text);
                setIsPasswordValid(isValid);
                
                if (isPasswordInvalid && isValid) setIsPasswordInvalid(false);
                
                // Atualiza também a validação da confirmação se ela já foi preenchida
                if (confirmPassword) {
                  const isConfirmValid = text === confirmPassword && isValid;
                  setIsConfirmPasswordValid(isConfirmValid);
                  if (isConfirmPasswordInvalid && isConfirmValid) {
                    setIsConfirmPasswordInvalid(false);
                  }
                }
                
                // Força re-render do campo de confirmação para atualizar a borda
                setForceUpdate(prev => prev + 1);
              }}
              onFocus={() => setPasswordFocused(true)}
              onBlur={() => setPasswordFocused(false)}
              placeholderTextColor="rgba(245, 245, 245, 0.5)"
              autoCorrect={false}
            />
            <TouchableOpacity
              onPress={() => setIsPasswordVisible(!isPasswordVisible)}
              onPressIn={() => onEyePressIn('password')}
              onPressOut={() => onEyePressOut('password')}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={isPasswordVisible ? 'Ocultar senha' : 'Mostrar senha'}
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

        {/* Confirmar Senha */}
        <View style={styles.inputWrapper}>
          <View style={styles.passwordContainer}>
            <TextInput
              style={[
                styles.passwordInput,
                isConfirmPasswordInvalid && styles.errorBorder,
                // Borda vermelha se o que foi digitado não segue a sequência da senha principal
                confirmPassword && password && !password.startsWith(confirmPassword) && styles.errorBorder,
                confirmPasswordFocused && !isConfirmPasswordInvalid && !isConfirmPasswordValid && !(confirmPassword && password && !password.startsWith(confirmPassword)) && styles.focusedBorder,
                isConfirmPasswordValid && styles.validBorder
              ]}
              placeholder="confirmar senha:"
              secureTextEntry={!isConfirmPasswordVisible}
              value={confirmPassword}
              onChangeText={text => {
                setConfirmPassword(text);
                
                const isPasswordValidated = validatePassword(password);
                const isConfirmValid = text === password && isPasswordValidated;
                setIsConfirmPasswordValid(isConfirmValid);
                
                if (isConfirmPasswordInvalid && isConfirmValid) setIsConfirmPasswordInvalid(false);
              }}
              onFocus={() => setConfirmPasswordFocused(true)}
              onBlur={() => setConfirmPasswordFocused(false)}
              placeholderTextColor="rgba(245, 245, 245, 0.5)"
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

        {/* Checklist de requisitos da senha (igual ao reset) */}
        <View style={styles.requirementsContainer}>
          <View style={styles.requirementRow}>
            <Octicons name={hasMinLength ? 'check' : 'x'} size={16} color={hasMinLength ? '#22c55e' : 'rgb(255, 65, 65)'} />
            <Text style={[styles.requirementText, hasMinLength ? styles.requirementTextMet : styles.requirementTextUnmet]}>Mínimo de 8 caracteres</Text>
          </View>
          <View style={styles.requirementRow}>
            <Octicons name={hasUppercase ? 'check' : 'x'} size={16} color={hasUppercase ? '#22c55e' : 'rgb(255, 65, 65)'} />
            <Text style={[styles.requirementText, hasUppercase ? styles.requirementTextMet : styles.requirementTextUnmet]}>Pelo menos 1 letra maiúscula</Text>
          </View>
          <View style={styles.requirementRow}>
            <Octicons name={hasNumber ? 'check' : 'x'} size={16} color={hasNumber ? '#22c55e' : 'rgb(255, 65, 65)'} />
            <Text style={[styles.requirementText, hasNumber ? styles.requirementTextMet : styles.requirementTextUnmet]}>Pelo menos 1 número</Text>
          </View>
          <View style={styles.requirementRow}>
            <Octicons name={passwordsMatch ? 'check' : 'x'} size={16} color={passwordsMatch ? '#22c55e' : 'rgb(255, 65, 65)'} />
            <Text style={[styles.requirementText, passwordsMatch ? styles.requirementTextMet : styles.requirementTextUnmet]}>As senhas devem coincidir</Text>
          </View>
          <View style={styles.requirementRow}>
            <Octicons name={hasSpecialChar ? 'check' : 'x'} size={16} color={hasSpecialChar ? '#22c55e' : 'rgb(255, 65, 65)'} />
            <Text style={[styles.requirementText, hasSpecialChar ? styles.requirementTextMet : styles.requirementTextUnmet]}>Pelo menos 1 caractere especial (!@#$%^&*()_+)</Text>
          </View>
        </View>
      </ScrollView>

      {/* Botão avançar */}
      <View style={styles.bottomContainer}>
        <TouchableOpacity 
          style={[styles.button, isCheckingEmail && styles.buttonDisabled]} 
          onPress={validateFields}
          disabled={isCheckingEmail}
        >
          <Text style={styles.buttonText}>
            {isCheckingEmail ? 'Verificando...' : 'Avançar'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Modal de requisitos removido conforme solicitado */}

      {/* Modal de email já existente */}
      <SuccessModal 
        visible={showEmailExistsModal}
        title="Email já cadastrado"
        message="Esse email já está em uso. Você pode corrigir o email ou fazer login se já possui uma conta."
        isError={true}
        isEmailAlreadyRegistered={true}
        onGoToRegister={handleCorrectEmail}
        onGoToLogin={handleGoToLogin}
        onClose={handleCorrectEmail}
      />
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
    marginTop: 48,
    marginBottom: 65,
  },
  formContainer: {
    paddingBottom: 120,
    alignItems: 'stretch',
  },
  inputWrapper: {
    position: 'relative',
    width: '100%',
    alignItems: 'stretch',
    marginBottom: 15,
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
    paddingRight: 45,
  },
  errorBorder: {
    borderColor: 'rgb(255, 65, 65)',
  },
  errorMessage: {
    color: 'rgb(255, 65, 65)',
    fontSize: 12,
    marginTop: 5,
    marginLeft: 16,
  },
  focusedBorder: {
    borderColor: '#F5F5F5',
    borderWidth: 1,
  },
  validBorder: {
    borderColor: '#22c55e',
    borderWidth: 1,
  },
  passwordsWrapper: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 15,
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
  eyeIcon: {},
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
  bottomContainer: {
    position: 'absolute',
    bottom: 80,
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
    marginBottom: -3,
  },
  buttonDisabled: {
    backgroundColor: '#cccccc',
  },
  buttonText: {
    color: '#000',
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#232323',
    borderRadius: 16,
    padding: 32,
    width: 340,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 12,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#F5F5F5',
    textAlign: 'center',
  },
  modalText: {
    fontSize: 18,
    color: '#F5F5F5',
    marginBottom: 32,
    textAlign: 'left',
    alignSelf: 'flex-start',
  },
  closeModalButton: {
    width: 140,
    height: 44,
    backgroundColor: '#fff',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 0,
    marginTop: 8,
  },
  closeModalButtonText: {
    color: '#000',
    fontSize: 17,
    fontWeight: 'bold',
  },
});