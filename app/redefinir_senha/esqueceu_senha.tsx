import AntDesign from '@expo/vector-icons/AntDesign';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  TextInput as RNTextInput,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';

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
  const [isEmailSending, setIsEmailSending] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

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
      return;
    }
    setIsEmailInvalid(false); // Limpa o erro se o email for válido
    setModalVisible(true); // Mostra o modal imediatamente
    setShowResend(true);
    setIsEmailSending(true);
    try {
      await fetch('http://192.168.0.142:3333/api/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      setEmailSent(true);
    } catch (err) {
      setModalVisible(false);
      setShowResend(false);
      alert('Erro ao enviar código. Tente novamente.');
    }
    setIsEmailSending(false);
  };

  // Verifica o código digitado
  const handleVerifyCode = async (inputCode?: string) => {
    setIsVerifying(true);
    setCodeError('');
    try {
      const res = await fetch('http://192.168.0.142:3333/api/verify-reset-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code: inputCode || code }),
      });
      const data = await res.json();
      if (data.valid) {
        setModalVisible(false);
        router.push({ pathname: '/redefinir_senha/redefinir', params: { email, code: inputCode || code } });
      } else {
        setCodeError('Código incorreto.');
      }
    } catch (err) {
      setCodeError('Erro ao verificar código.');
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
      await fetch('http://192.168.0.142:3333/api/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
    } catch (err) {
      alert('Erro ao reenviar código. Tente novamente.');
    }
  };

  return (
    <View style={styles.container}>
      {!modalVisible && (
        <>
          <TouchableOpacity style={styles.backButton} onPress={() => router.replace('/login')}>
            <AntDesign name="left" size={30} color="#fff" />
          </TouchableOpacity>

          <Text style={styles.title}>Redefinir senha</Text>

          <View style={styles.formContainer}>
            <View style={styles.inputWrapper}>
              <TextInput
                placeholder="email:"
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
                }}
                onFocus={() => setEmailFocused(true)}
                onBlur={() => setEmailFocused(false)}
                autoCapitalize="none"
                keyboardType="email-address"
              />
            </View>
          </View>

          <View style={styles.bottomContainer}>
            <TouchableOpacity 
              style={[styles.button, isEmailSending && styles.buttonDisabled]} 
              onPress={handleAdvance}
              disabled={isEmailSending}
            >
              <Text style={styles.buttonText}>
                {isEmailSending ? '📧 Enviando...' : 'Avançar'}
              </Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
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
        </View>
      </Modal>

      {!modalVisible && showResendHint && (
        <TouchableOpacity style={styles.resendButton} onPress={() => setResendModalVisible(true)}>
          <Text style={styles.resendButtonText}>não recebeu o email?</Text>
        </TouchableOpacity>
      )}

      <Modal
        visible={resendModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setResendModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Atenção</Text>
            <View style={{ marginBottom: 24 }}>
              <Text style={styles.modalText}>{'• Verifique se o seu email está correto.'}</Text>
              <Text style={styles.modalText}>{'• Espere alguns minutos, às vezes o link pode demorar para chegar.'}</Text>
              <Text style={styles.modalText}>{'• Olhe na caixa de spam ou lixo eletrônico.'}</Text>
            </View>
            <TouchableOpacity style={styles.modalButton} onPress={() => setResendModalVisible(false)}>
              <Text style={styles.modalButtonText}>Fechar</Text>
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
    paddingVertical: 20,
    paddingHorizontal: 16,
    borderRadius: 10,
    fontSize: 16,
    color: '#F5F5F5',
    borderWidth: 1,
    borderColor: 'transparent',
    marginBottom: 1,
  },

  button: {
    width: 280,
    height: 60,
    backgroundColor: '#fff',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },

  buttonDisabled: {
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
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
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#232323',
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    width: 340, // menor
    minHeight: 220, // reduzido
    maxWidth: '98%',
    overflow: 'hidden',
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
    color: '#E76F51',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  codeBoxesContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 18,
    marginBottom: 10,
    maxWidth: 320,
    alignSelf: 'center',
    width: '100%', // garante centralização
  },
  codeBox: {
    width: 38,
    height: 48,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: 'transparent', // sem borda branca
    backgroundColor: '#292929', // fundo levemente destacado
    marginHorizontal: 5,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  codeBoxLarge: {
    width: 44, // reduzido para caber 6 quadrados em 320px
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
    borderColor: '#E76F51', // só o quadrado atual fica laranja
    backgroundColor: '#35312e', // destaque sutil no ativo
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
});