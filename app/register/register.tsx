import AntDesign from '@expo/vector-icons/AntDesign';
import Octicons from '@expo/vector-icons/Octicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';

export default function RegisterStartScreen() {
  // Estados dos campos
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Estados de validação
  const [isNameInvalid, setIsNameInvalid] = useState(false);
  const [isEmailInvalid, setIsEmailInvalid] = useState(false);
  const [isPasswordInvalid, setIsPasswordInvalid] = useState(false);
  const [isConfirmPasswordInvalid, setIsConfirmPasswordInvalid] = useState(false);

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
  const [showPasswordInfo, setShowPasswordInfo] = useState(false);

  const router = useRouter();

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

  // Função de validação de email
  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  // Função de validação de nome
  const validateName = (name: string) => {
    return name.trim().length >= 2;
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

  // Salvar dados do formulário
  const saveFormData = async () => {
    try {
      await AsyncStorage.setItem('registerForm', JSON.stringify({ name, email, password, confirmPassword }));
    } catch (e) {}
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
    await saveFormData();
    router.push({ pathname: '/register/register_segunda_etapa', params: { name, email, password } });
  };

  // Limpar dados ao sair
  const clearRegisterData = async () => {
    try {
      await AsyncStorage.removeItem('registerForm');
      await AsyncStorage.removeItem('registerSecondStep');
    } catch (e) {}
  };

  return (
    <View style={styles.container}>
      {/* Botão de voltar */}
      <TouchableOpacity style={styles.backButton} onPress={async () => {
        await clearRegisterData();
        router.replace('/login');
      }}>
        <AntDesign name="left" size={30} color="#fff" />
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
              isEmailInvalid && styles.errorBorder,
              emailFocused && !isEmailInvalid && !isEmailValid && styles.focusedBorder,
              isEmailValid && styles.validBorder
            ]}
            placeholder="email:"
            value={email}
            onChangeText={text => {
              setEmail(text);
              
              const isValid = validateEmail(text);
              setIsEmailValid(isValid);
              
              if (isEmailInvalid && isValid) setIsEmailInvalid(false);
            }}
            onFocus={() => setEmailFocused(true)}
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
              }}
              onFocus={() => setPasswordFocused(true)}
              onBlur={() => setPasswordFocused(false)}
              placeholderTextColor="rgba(245, 245, 245, 0.5)"
              autoCorrect={false}
            />
            <TouchableOpacity style={styles.eyeIcon} onPress={() => setIsPasswordVisible(!isPasswordVisible)}>
              {isPasswordVisible ? (
                <Octicons name="eye" size={20} color="#F5F5F5" />
              ) : (
                <Octicons name="eye-closed" size={20} color="#F5F5F5" />
              )}
            </TouchableOpacity>
            <TouchableOpacity style={styles.infoIcon} onPress={() => setShowPasswordInfo(true)}>
              <AntDesign name="infocirlceo" size={20} color="#F5F5F5" />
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
                confirmPasswordFocused && !isConfirmPasswordInvalid && !isConfirmPasswordValid && styles.focusedBorder,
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
            <TouchableOpacity style={styles.eyeIcon} onPress={() => setIsConfirmPasswordVisible(!isConfirmPasswordVisible)}>
              {isConfirmPasswordVisible ? (
                <Octicons name="eye" size={20} color="#F5F5F5" />
              ) : (
                <Octicons name="eye-closed" size={20} color="#F5F5F5" />
              )}
            </TouchableOpacity>
            <TouchableOpacity style={styles.infoIcon} onPress={() => setShowPasswordInfo(true)}>
              <AntDesign name="infocirlceo" size={20} color="#F5F5F5" />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Botão avançar */}
      <View style={styles.bottomContainer}>
        <TouchableOpacity style={styles.button} onPress={validateFields}>
          <Text style={styles.buttonText}>Avançar</Text>
        </TouchableOpacity>
      </View>

      {/* Modal de requisitos de senha */}
      <Modal
        visible={showPasswordInfo}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPasswordInfo(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              Requisitos para{"\n"}
              <Text style={{ color: '#E76F51' }}>Senha</Text>
            </Text>
            <Text style={styles.modalText}>
              • Mínimo de 8 caracteres{"\n"}
              • Pelo menos 1 letra maiúscula{"\n"}
              • Pelo menos 1 número{"\n"}
              • As senhas devem coincidir{"\n"}
              • Pelo menos 1 caractere especial (!@#$%^&*()_+)
            </Text>
            <TouchableOpacity style={styles.closeModalButton} onPress={() => setShowPasswordInfo(false)}>
              <Text style={styles.closeModalButtonText}>Fechar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
    marginTop: -15,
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
    paddingVertical: 20,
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
  focusedBorder: {
    borderColor: '#F5F5F5',
    borderWidth: 1,
  },
  validBorder: {
    borderColor: '#22c55e', // Verde quando válido
    borderWidth: 1,
  },
  passwordsWrapper: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 15,
  },
  passwordContainer: {
    position: 'relative',
    width: '100%', 
  },
  passwordInput: {
    width: '100%', 
    backgroundColor: '#2A2A2A',
    paddingVertical: 20,
    paddingHorizontal: 16,
    borderRadius: 10,
    fontSize: 16,
    color: '#F5F5F5',
    borderWidth: 1,
    borderColor: 'transparent',
    paddingRight: 110,
  },
  eyeIcon: {
    position: 'absolute',
    right: 45,
    top: '50%',
    transform: [{ translateY: -12 }],
  },
  eyeIconImage: {
    width: 24,
    height: 24,
    resizeMode: 'contain',
  },
  infoIcon: {
    position: 'absolute',
    right: 10,
    top: '50%',
    transform: [{ translateY: -12 }],
    zIndex: 2,
  },
  infoIconImage: {
    width: 22,
    height: 22,
    resizeMode: 'contain',
    tintColor: '#F5F5F5',
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 50,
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