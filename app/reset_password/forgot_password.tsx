import AntDesign from '@expo/vector-icons/AntDesign';
import Octicons from '@expo/vector-icons/Octicons';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  TextInput as RNTextInput,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import SuccessModal from '../../components/SuccessModal';
import { api } from '../../services/api';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [isEmailInvalid, setIsEmailInvalid] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [showResend, setShowResend] = useState(false);
  const [resendModalVisible, setResendModalVisible] = useState(false);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  // Estado para mostrar o aviso de reenvio só após fechar o modal de código
  const [showResendHint, setShowResendHint] = useState(false);
  // Estado para contagem regressiva e controle do botão de reenvio
  const [timer, setTimer] = useState(60);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Estados para melhorar o feedback visual
  const [emailSent, setEmailSent] = useState(false);
  // Erro inline para e-mail não encontrado/ inválido
  const [emailError, setEmailError] = useState('');
  const [showLoadingModal, setShowLoadingModal] = useState(false);
  const [showSuccessState, setShowSuccessState] = useState(false);
  const [loadingStep, setLoadingStep] = useState<'verifying' | 'sending'>('verifying');
  // Loader Chef (igual ao login)
  const [showChefLoader, setShowChefLoader] = useState(false);
  const [chefExit, setChefExit] = useState(false);
  const [checkOutcome, setCheckOutcome] = useState<'pending' | 'success' | 'error'>('pending');
  // Controle de duração mínima do loader (igual ao login)
  const [_chefMinTimerDone, setChefMinTimerDone] = useState(false);
  const chefMinTimerDoneRef = useRef(false);
  const chefTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const checkOutcomeRef = useRef<'pending' | 'success' | 'error'>('pending');
  // Estado de bloqueio/indicador, como no login, para manter consistência com SuccessModal
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (modalVisible) {
      setTimer(60);
    }
  }, [modalVisible]);

  useEffect(() => {
    if (modalVisible && timer > 0) {
      timerRef.current = setTimeout(() => setTimer(timer - 1), 1000);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [timer, modalVisible]);

  // Envia o código para o email
  const handleAdvance = async () => {
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setIsEmailInvalid(true);
      setEmailError('Digite um e-mail válido.');
      return;
    }
    setIsEmailInvalid(false); // Limpa o erro se o email for válido
    setEmailError('');
  setShowLoadingModal(true); // Mostra o modal de loading
  setIsLoading(true);
  setShowSuccessState(false); // Reset do estado de sucesso
  setLoadingStep('verifying'); // Inicia com verificação
  // Inicia loader Chef
  setShowChefLoader(true);
  setChefExit(false);
  setCheckOutcome('pending');
  checkOutcomeRef.current = 'pending';
  // Duração mínima de exibição do loader: 1000ms (igual login)
  if (chefTimerRef.current) {
    clearTimeout(chefTimerRef.current);
    chefTimerRef.current = null;
  }
  setChefMinTimerDone(false);
  chefMinTimerDoneRef.current = false;
  chefTimerRef.current = setTimeout(() => {
    setChefMinTimerDone(true);
    chefMinTimerDoneRef.current = true;
    if (checkOutcomeRef.current !== 'pending') {
      setChefExit(true);
    }
  }, 1000);
    
    try {
      const response = await api.post('/forgot-password', { email });
      const data = response.data;
      
      // Verificar se foi sucesso
      if (data.success === true) {
        // Sinaliza sucesso e inicia saída do loader
        setCheckOutcome('success');
        checkOutcomeRef.current = 'success';
        if (chefMinTimerDoneRef.current) {
          setChefExit(true);
        }
      } else {
        // Mostra erro inline e sai do loading sem exibir modal
        setIsEmailInvalid(true);
        setEmailError('E-mail não cadastrado.');
        setCheckOutcome('error');
        checkOutcomeRef.current = 'error';
        if (chefMinTimerDoneRef.current) {
          setChefExit(true);
        }
      }
    } catch (err: any) {
      if (err.response) {
        // Mostra erro inline e aciona saída do loader
        setIsEmailInvalid(true);
        setEmailError('E-mail não cadastrado.');
        setCheckOutcome('error');
        checkOutcomeRef.current = 'error';
        if (chefMinTimerDoneRef.current) {
          setChefExit(true);
        }
      } else {
        console.error('Erro na requisição:', err);
        setShowLoadingModal(false);
        setIsLoading(false);
        setShowChefLoader(false);
        setChefMinTimerDone(false);
        chefMinTimerDoneRef.current = false;
        if (chefTimerRef.current) {
          clearTimeout(chefTimerRef.current);
          chefTimerRef.current = null;
        }
        alert('Erro ao enviar código. Tente novamente.');
      }
    }
  };

  // Verifica o código digitado
  const handleVerifyCode = async (inputCode?: string) => {
    setIsVerifying(true);
    setCodeError('');
    try {
      const response = await api.post('/verify-reset-code', { email, code: inputCode || code });
      const data = response.data;
      if (data.valid) {
        setModalVisible(false);
        router.push({ pathname: '/reset_password/reset', params: { email, code: inputCode || code } });
      } else {
        setCodeError('Código incorreto.');
      }
    } catch (err: any) {
      if (err.response && err.response.data && err.response.data.error) {
        setCodeError(err.response.data.error);
      } else {
        setCodeError('Erro ao verificar código.');
      }
    }
    setIsVerifying(false);
  };

  // Substitui o campo de código por quadradinhos
  const renderCodeInputs = () => {
    const boxes = [];
    for (let i = 0; i < 6; i++) {
      boxes.push(
        <View
          key={i}
          style={[
            styles.codeBoxLarge,
            codeError && styles.errorBorder,
            code.length === i && !codeError && styles.codeBoxActive,
          ]}
        >
          <Text style={styles.codeDigit}>{code[i] || ''}</Text>
        </View>
      );
    }
    return (
      <TouchableOpacity
        activeOpacity={1}
        style={styles.codeBoxesContainer}
        onPress={() => codeInputRef.current && codeInputRef.current.focus()}
      >
        {boxes}
        <RNTextInput
          ref={codeInputRef}
          value={code}
          onChangeText={t => {
            const newCode = t.replace(/[^0-9]/g, '').slice(0, 6);
            setCode(newCode);
            if (codeError) setCodeError('');
            if (newCode.length === 6) handleVerifyCode(newCode);
          }}
          keyboardType="number-pad"
          maxLength={6}
          style={styles.hiddenInput}
          autoFocus
          caretHidden
        />
      </TouchableOpacity>
    );
  };

  const codeInputRef = React.useRef<RNTextInput>(null);

  // Função para mascarar o e-mail: mostra sempre 3 caracteres e até 7 asteriscos, nunca mais que 10 caracteres antes do @
  function maskEmail(email: string) {
    if (!email) return '';
    const [user, domain] = email.split('@');
    if (!user || !domain) return email;
    const visible = user.slice(0, 3);
    const maxMasked = 10 - visible.length;
    const masked = '*'.repeat(Math.min(Math.max(user.length - 3, 1), maxMasked));
    return `${visible}${masked}@${domain}`;
  }

  const handleResendCode = async () => {
    setTimer(60);
    try {
      await api.post('/forgot-password', { email });
    } catch (err) {
      alert('Erro ao reenviar código. Tente novamente.');
    }
  };

  return (
    <View style={styles.container}>
      {!modalVisible && (
        <>
          <TouchableOpacity style={styles.backButton} onPress={() => router.replace('/login')}>
            <Octicons name="chevron-left" size={30} color="#fff" />
          </TouchableOpacity>

          <Text style={styles.title}>Redefinir senha</Text>

          <View style={styles.formContainer}>
            <View style={styles.inputWrapper}>
              <TextInput
                placeholder="e-mail:"
                placeholderTextColor="rgba(245, 245, 245, 0.5)"
                style={[
                  styles.input,
                  isEmailInvalid && styles.errorBorder,
                  emailFocused && !isEmailInvalid && styles.focusedBorder
                ]}
                value={email}
                onChangeText={text => {
                  setEmail(text);
                  setIsEmailInvalid(false);
                  if (emailError) setEmailError('');
                }}
                onFocus={() => setEmailFocused(true)}
                onBlur={() => setEmailFocused(false)}
                autoCapitalize="none"
                keyboardType="email-address"
              />
              {!!emailError && (
                <Text style={styles.inlineErrorText}>{emailError}</Text>
              )}
            </View>
          </View>

          <View style={styles.bottomContainer}>
            <TouchableOpacity 
              style={styles.button} 
              onPress={handleAdvance}
            >
              <Text style={styles.buttonText}>
                Avançar
              </Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      {/* Modal de Loading/Sucesso */}
      <SuccessModal
        visible={showLoadingModal}
        onClose={() => {}}
        title={showChefLoader ? '' : (loadingStep === 'verifying' ? 'Verificando e-mail...' : 'Enviando código...')}
        message={showChefLoader ? '' : (loadingStep === 'verifying' ? 'Aguarde enquanto verificamos se o e-mail está cadastrado.' : 'Aguarde enquanto enviamos o código de verificação para seu e-mail.')}
        buttonText=""
        isLoading={isLoading}
        successLogoSource={require('../../assets/images/Chef.png')}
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
          setChefExit(false);
          setChefMinTimerDone(false);
          chefMinTimerDoneRef.current = false;
          if (checkOutcome === 'success') {
            setModalVisible(true);
            setShowResend(true);
            setEmailSent(true);
          }
          setCheckOutcome('pending');
          checkOutcomeRef.current = 'pending';
        }}
      />

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <TouchableOpacity
              style={{ position: 'absolute', top: 12, left: 12, zIndex: 2 }}
              onPress={() => {
                setModalVisible(false);
                setShowResendHint(true);
              }}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <AntDesign name="close" size={24} color="#F5F5F5" />
            </TouchableOpacity>
            <Text style={{ color: 'rgba(245,245,245,0.7)', fontSize: 15, fontWeight: 'normal', textAlign: 'center', marginBottom: 2, marginTop: 8 }}>
              Digite o código enviado para:
            </Text>
            <Text
              style={{ color: '#F5F5F5', fontSize: 16, fontWeight: 'bold', textAlign: 'center', marginBottom: 18 }}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {maskEmail(email)}
            </Text>
            {renderCodeInputs()}
            <View style={{ alignItems: 'center', width: '100%' }}>
              {timer > 0 ? (
                <Text style={{ color: 'rgba(245,245,245,0.7)', fontSize: 14, marginTop: 8 }}>
                  Não recebeu o código? Espere {String(Math.floor(timer / 60)).padStart(2, '0')}:{String(timer % 60).padStart(2, '0')}
                </Text>
              ) : (
                <TouchableOpacity
                  style={{ backgroundColor: '#363636', borderRadius: 8, paddingVertical: 10, paddingHorizontal: 32, marginTop: 32 }}
                  onPress={handleResendCode}
                >
                  <Text style={{ color: '#bbb', fontWeight: '500', fontSize: 16 }}>Reenviar código</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {!modalVisible && showResendHint && (
        <TouchableOpacity style={styles.resendButton} onPress={() => setResendModalVisible(true)}>
              <Text style={styles.resendButtonText}>não recebeu o e-mail?</Text>
        </TouchableOpacity>
      )}

      <Modal
        visible={resendModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setResendModalVisible(false)}
      >
        <View style={styles.popoverOverlay}>
          <View style={styles.popoverContent}>
            <Text style={styles.popoverTitle}>Atenção</Text>
            <Text style={styles.popoverText}>
              • Verifique se o seu e-mail está correto.{"\n"}
              • Espere alguns minutos, às vezes o link pode demorar para chegar.{"\n"}
              • Olhe na caixa de spam ou lixo eletrônico.
            </Text>
            <TouchableOpacity style={styles.popoverButton} onPress={() => setResendModalVisible(false)}>
              <Text style={styles.popoverButtonText}>Fechar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal de e-mail não cadastrado removido: erro agora é inline abaixo do input */}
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
    marginTop: 72,
  },
  formContainer: {
    width: '100%',
    marginTop: 140,
    alignItems: 'center',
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
    fontSize: 16,
    color: '#F5F5F5',
    borderWidth: 1,
    borderColor: 'transparent',
    marginBottom: 1,
  },
  inlineErrorText: {
    color: 'rgb(255, 65, 65)',
    fontSize: 15,
    marginTop: 6,
    marginLeft: 4,
    alignSelf: 'flex-start',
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
  modalOverlay: {
    flex: 1,
    backgroundColor: '#1E1E1E', 
    justifyContent: 'center', 
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#232323',
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    width: 340,
    minHeight: 220,
    maxWidth: '98%',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#F5F5F5', 
    marginBottom: 10,
    textAlign: 'center',
  },
  modalText: {
    color: '#F5F5F5',
    fontSize: 16,
    textAlign: 'center', 
    marginBottom: 8,
  },
  modalEmail: {
    color: '#E76F51',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 18,
    textAlign: 'center',
  },
  modalButton: {
    backgroundColor: '#fff', 
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 32,
    alignItems: 'center',
  },
  modalButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: 'bold',
  },
  resendButton: {
    marginTop: 18,
    alignSelf: 'center',
  },
  resendButtonText: {
    color: 'rgba(245,245,245,0.7)', 
    fontSize: 15, 
    fontWeight: 'normal', 
    textAlign: 'center',
    textDecorationLine: 'underline', 
  },
  codeBoxesContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 18,
    marginBottom: 10,
    maxWidth: 320,
    alignSelf: 'center',
    width: '100%', 
  },
  codeBox: {
    width: 38,
    height: 48,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: 'transparent', 
    backgroundColor: '#292929', 
    marginHorizontal: 5,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  codeBoxLarge: {
    width: 44,
    height: 62,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: '#292929',
    marginHorizontal: 4,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  codeBoxActive: {
    borderColor: '#E76F51', 
    backgroundColor: '#35312e', 
  },
  codeDigit: {
    fontSize: 28,
    color: '#F5F5F5',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  hiddenInput: {
    position: 'absolute',
    opacity: 0,
    width: 1,
    height: 1,
  },
  modalOverlayEmailNotFound: {
    flex: 1,
    backgroundColor: '#1E1E1E', 
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContentEmailNotFound: {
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
  modalTitleEmailNotFound: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#F5F5F5',
    textAlign: 'center',
  },
  modalTextEmailNotFound: {
    fontSize: 16,
    color: 'rgba(245, 245, 245, 0.8)',
    marginBottom: 32,
    textAlign: 'center',
    lineHeight: 22,
  },
  modalButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    gap: 12,
  },
  modalButtonSecondary: {
    flex: 1,
    height: 44,
    backgroundColor: 'transparent',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F5F5F5',
  },
  modalButtonPrimary: {
    width: 140,
    height: 44,
    backgroundColor: '#fff',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalButtonTextSecondary: {
    color: '#F5F5F5',
    fontSize: 16,
    fontWeight: 'bold',
  },
  modalButtonTextPrimary: {
    color: '#000',
    fontSize: 16,
    fontWeight: 'bold',
  },
  popoverOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  popoverContent: {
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
  popoverTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#F5F5F5',
    textAlign: 'center',
  },
  popoverText: {
    fontSize: 18,
    color: '#F5F5F5',
    marginBottom: 32, 
    textAlign: 'left',
    alignSelf: 'flex-start',
  },
  popoverButton: {
    width: 140,
    height: 44,
    backgroundColor: '#fff', 
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 0,
    marginTop: 8,
  },
  popoverButtonText: {
    color: '#000',
    fontSize: 17,
    fontWeight: 'bold',
  },
});
