import AntDesign from '@expo/vector-icons/AntDesign';
import Octicons from '@expo/vector-icons/Octicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import SuccessModal from '../../components/SuccessModal';

export default function RedefinirSenhaScreen() {
  const router = useRouter();
  const { email, code } = useLocalSearchParams();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isPasswordInvalid, setIsPasswordInvalid] = useState(false);
  const [isConfirmInvalid, setIsConfirmInvalid] = useState(false);
  const [isPasswordValid, setIsPasswordValid] = useState(false);
  const [isConfirmPasswordValid, setIsConfirmPasswordValid] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showPasswordInfo, setShowPasswordInfo] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isConfirmPasswordVisible, setIsConfirmPasswordVisible] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [confirmPasswordFocused, setConfirmPasswordFocused] = useState(false);
  
  // Estados para o modal de sucesso
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showSuccessState, setShowSuccessState] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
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
      
      const res = await fetch('http://192.168.0.142:3333/api/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code, newPassword: password }),
      });
      const data = await res.json();
      
      if (data.success) {
        // Mostra estado de sucesso por 2 segundos
        setShowSuccessState(true);
        
        setTimeout(() => {
          setShowSuccessModal(false);
          // Volta para login após fechar o modal
          router.replace('/login');
        }, 2000);
      } else {
        // Mostra modal de erro
        setShowSuccessModal(false);
        setErrorMessage(data.error || 'Não foi possível redefinir a senha.');
        setShowErrorModal(true);
      }
    } catch (err) {
      // Mostra modal de erro
      setShowSuccessModal(false);
      setErrorMessage('Erro ao redefinir senha.');
      setShowErrorModal(true);
    }
  };

  const handleConfirmPasswordChange = (text: string) => {
    setConfirmPassword(text);
    const isPasswordValidated = validatePassword(password);
    // Verde enquanto o texto digitado for exatamente o início da senha principal
    if (text.length > 0 && password.startsWith(text)) {
      setIsConfirmInvalid(false);
      setIsConfirmPasswordValid(false); // Só fica verde mesmo quando for igual e válida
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
      <TouchableOpacity style={styles.backButton} onPress={() => router.replace('/login')} hitSlop={{ top: 16, bottom: 16, left: 16, right: 16 }}>
        <AntDesign name="left" size={30} color="#fff" />
      </TouchableOpacity>
      <Text style={styles.title}>Nova senha</Text>
      <View style={styles.formContainer}>
        <View style={styles.inputWrapper}>
          <View style={{ position: 'relative' }}>
            <TextInput
              placeholder="nova senha:"
              placeholderTextColor="rgba(245, 245, 245, 0.5)"
              style={[
                styles.input, 
                passwordFocused && !isPasswordInvalid && !isPasswordValid && styles.focusedBorder,
                isPasswordInvalid && styles.errorBorder, // Erro sempre sobrepõe
                isPasswordValid && styles.validBorder, // Verde quando válido
                { paddingRight: 110 }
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
        <View style={styles.inputWrapper}>
          <View style={{ position: 'relative' }}>
            <TextInput
              placeholder="confirmar nova senha:"
              placeholderTextColor="rgba(245, 245, 245, 0.5)"
              style={[
                styles.input, 
                confirmPasswordFocused && !isConfirmInvalid && !isConfirmPasswordValid && styles.focusedBorder,
                isConfirmInvalid && styles.errorBorder, // Erro sempre sobrepõe
                isConfirmPasswordValid && styles.validBorder, // Verde quando válido
                { paddingRight: 110 }
              ]}
              value={confirmPassword}
              onChangeText={handleConfirmPasswordChange}
              onFocus={() => setConfirmPasswordFocused(true)}
              onBlur={() => setConfirmPasswordFocused(false)}
              secureTextEntry={!isConfirmPasswordVisible}
              autoCapitalize="none"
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
      </View>
      <View style={styles.bottomContainer}>
        <TouchableOpacity style={styles.button} onPress={handleReset} disabled={showSuccessModal}>
          <Text style={styles.buttonText}>{showSuccessModal ? 'Trocando...' : 'Trocar senha'}</Text>
        </TouchableOpacity>
      </View>

      {/* Modal de requisitos de senha */}
      {showPasswordInfo && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalContentInfoSenha}>
            <Text style={styles.modalTitleInfoSenha}>
              Requisitos para{"\n"}
              <Text style={{ color: '#E76F51' }}>Senha</Text>
            </Text>
            <Text style={styles.modalTextInfoSenha}>
              • Mínimo de 8 caracteres{"\n"}
              • Pelo menos 1 letra maiúscula{"\n"}
              • Pelo menos 1 número{"\n"}
              • As senhas devem coincidir{"\n"}
              • Pelo menos 1 caractere especial (!@#$%^&*()_+)
            </Text>
            <TouchableOpacity style={styles.closeModalButtonInfoSenha} onPress={() => setShowPasswordInfo(false)}>
              <Text style={styles.closeModalButtonTextInfoSenha}>Fechar</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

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
    marginTop: 120,
    alignItems: 'center',
  },
  inputWrapper: {
    width: '100%',
    alignItems: 'stretch',
    position: 'relative',
    marginBottom: 15,
  },
  eyeIcon: {
    position: 'absolute',
    right: 45,
    top: '50%',
    transform: [{ translateY: -10 }], // Centraliza verticalmente igual ao infoIcon
    zIndex: 2,
  },
  infoIcon: {
    position: 'absolute',
    right: 12,
    top: '50%',
    transform: [{ translateY: -10 }],
    zIndex: 2,
    fontSize: 18,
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
    marginBottom: 1,
    paddingRight: 110, // espaço para os ícones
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
    borderColor: '#22c55e', // Verde quando válido
    borderWidth: 1,
  },
  // Adicione os estilos do modal idênticos ao do input senha da tela de registro:
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  modalContentInfoSenha: {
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
  modalTitleInfoSenha: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#F5F5F5',
    textAlign: 'center',
  },
  modalTextInfoSenha: {
    fontSize: 18,
    color: '#F5F5F5',
    marginBottom: 32,
    textAlign: 'left',
    alignSelf: 'flex-start',
  },
  closeModalButtonInfoSenha: {
    width: 140,
    height: 44,
    backgroundColor: '#fff',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 0,
    marginTop: 8,
  },
  closeModalButtonTextInfoSenha: {
    color: '#000',
    fontSize: 17,
    fontWeight: 'bold',
  },
});
