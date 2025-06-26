import AntDesign from '@expo/vector-icons/AntDesign';
import Octicons from '@expo/vector-icons/Octicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    Alert,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';

export default function RedefinirSenhaScreen() {
  const router = useRouter();
  const { email, code } = useLocalSearchParams();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isPasswordInvalid, setIsPasswordInvalid] = useState(false);
  const [isConfirmInvalid, setIsConfirmInvalid] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showPasswordInfo, setShowPasswordInfo] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isConfirmPasswordVisible, setIsConfirmPasswordVisible] = useState(false);

  const handleReset = async () => {
    setIsPasswordInvalid(false);
    setIsConfirmInvalid(false);
    let hasError = false;
    if (!password || password.length < 6) {
      setIsPasswordInvalid(true);
      hasError = true;
    }
    if (!confirmPassword || password !== confirmPassword) {
      setIsConfirmInvalid(true);
      hasError = true;
    }
    if (hasError) return;
    setIsLoading(true);
    try {
      const res = await fetch('http://192.168.0.142:3333/api/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code, newPassword: password }),
      });
      const data = await res.json();
      if (data.success) {
        Alert.alert('Sucesso', 'Senha redefinida com sucesso!');
        router.replace('/login');
      } else {
        Alert.alert('Erro', data.error || 'Não foi possível redefinir a senha.');
      }
    } catch (err) {
      Alert.alert('Erro', 'Erro ao redefinir senha.');
    }
    setIsLoading(false);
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
              style={[styles.input, isPasswordInvalid && styles.errorBorder, { paddingRight: 110 }]}
              value={password}
              onChangeText={text => {
                setPassword(text);
                if (isPasswordInvalid) setIsPasswordInvalid(false);
              }}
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
              style={[styles.input, isConfirmInvalid && styles.errorBorder, { paddingRight: 110 }]}
              value={confirmPassword}
              onChangeText={text => {
                setConfirmPassword(text);
                if (isConfirmInvalid) setIsConfirmInvalid(false);
              }}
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
        <TouchableOpacity style={styles.button} onPress={handleReset} disabled={isLoading}>
          <Text style={styles.buttonText}>{isLoading ? 'Trocando...' : 'Trocar senha'}</Text>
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
