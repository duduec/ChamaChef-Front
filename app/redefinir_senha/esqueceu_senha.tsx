import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Image,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [isEmailInvalid, setIsEmailInvalid] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [showResend, setShowResend] = useState(false);
  const [resendModalVisible, setResendModalVisible] = useState(false);

  const handleAdvance = () => {
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setIsEmailInvalid(true);
      return;
    }
    setModalVisible(true);
    setShowResend(true);
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={() => router.replace('/login')}>
        <Image
          source={require('../../assets/icons/Voltar.png')}
          style={styles.backImage}
        />
      </TouchableOpacity>

      <Text style={styles.title}>Redefinir senha</Text>

      <View style={styles.formContainer}>
        <View style={styles.inputWrapper}>
          <TextInput
            placeholder="email:"
            placeholderTextColor="rgba(245, 245, 245, 0.5)"
            style={[styles.input, isEmailInvalid && styles.errorBorder]}
            value={email}
            onChangeText={text => {
              setEmail(text);
              setIsEmailInvalid(false);
            }}
            autoCapitalize="none"
            keyboardType="email-address"
            onBlur={() => setIsEmailInvalid(!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))}
          />
        </View>
      </View>

      <View style={styles.bottomContainer}>
        <TouchableOpacity style={styles.button} onPress={handleAdvance}>
          <Text style={styles.buttonText}>Avançar</Text>
        </TouchableOpacity>
      </View>

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Link enviado!</Text>
            <Text style={styles.modalText}>
              O link de redefinição de senha foi enviado para:
            </Text>
            <Text style={styles.modalEmail}>{email}</Text>
            <TouchableOpacity style={styles.modalButton} onPress={() => setModalVisible(false)}>
              <Text style={styles.modalButtonText}>Fechar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {showResend && (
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
    width: '100%', // Igual ao login
    alignItems: 'stretch',
    position: 'relative',
    marginBottom: 15,
  },

  input: {
    width: '100%', // Igual ao login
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
    width: 320,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#F5F5F5', // Cor padrão
    marginBottom: 10,
    textAlign: 'center',
  },
  modalText: {
    color: '#F5F5F5',
    fontSize: 16,
    textAlign: 'center', // Centralizado novamente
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
    backgroundColor: '#fff', // Igual ao botão Avançar
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 32,
    alignItems: 'center',
  },
  modalButtonText: {
    color: '#000', // Igual ao botão Avançar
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
});