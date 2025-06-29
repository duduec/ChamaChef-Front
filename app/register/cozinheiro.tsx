import AntDesign from '@expo/vector-icons/AntDesign';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import CustomSelect from '../../components/CustomSelect';
import SuccessModal from '../../components/SuccessModal';
import { registerUser } from '../../services/auth';

export default function CozinheiroRoleScreen() {
  const [role, setRole] = useState('');
  const [interest, setInterest] = useState('');
  const [roleOpen, setRoleOpen] = useState(false);
  const [interestOpen, setInterestOpen] = useState(false);
  const [isRoleInvalid, setIsRoleInvalid] = useState(false);
  const [isInterestInvalid, setIsInterestInvalid] = useState(false);
  
  // Estados de validação positiva (bordas verdes)
  const [isRoleValid, setIsRoleValid] = useState(false);
  const [isInterestValid, setIsInterestValid] = useState(false);
  
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [isClosingModal, setIsClosingModal] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);

  const router = useRouter();
  const {
    name,
    email,
    phone,
    birthDate,
    password,
    userType,
    city
  } = useLocalSearchParams();

  // Funções de validação
  const validateRole = (role: string) => {
    return role !== null && role !== '';
  };

  const validateInterest = (interest: string) => {
    return interest !== null && interest !== '';
  };

  React.useEffect(() => {
    // Carrega dados salvos ao entrar na tela
    (async () => {
      const saved = await AsyncStorage.getItem('register_cozinheiro');
      if (saved) {
        const data = JSON.parse(saved);
        setRole(data.role || '');
        setInterest(data.interest || '');
        
        // Atualizar estados de validação
        if (data.role) setIsRoleValid(validateRole(data.role));
        if (data.interest) setIsInterestValid(validateInterest(data.interest));
      }
    })();
  }, []);

  React.useEffect(() => {
    // Salva sempre que mudar
    AsyncStorage.setItem('register_cozinheiro', JSON.stringify({
      role, interest
    }));
  }, [role, interest]);

  const handleAdvance = async () => {
    let hasError = false;
    if (!role) { setIsRoleInvalid(true); hasError = true; } else { setIsRoleInvalid(false); }
    if (!interest) { setIsInterestInvalid(true); hasError = true; } else { setIsInterestInvalid(false); }
    if (hasError) return;
    
    // Mostrar modal imediatamente
    setIsRegistering(true);
    setShowSuccessModal(true);
    
    const dadosCadastro = {
      name: String(name),
      email: String(email),
      phone: String(phone),
      birthDate: String(birthDate),
      city: String(city),
      password: String(password),
      userType: String(userType),
      role,
      interest
    };
    
    try {
      const result = await registerUser(dadosCadastro);
      // API deu sucesso - atualizar estado do modal
      setIsRegistering(false);
      
      // Redirecionar automaticamente após 2 segundos
      setTimeout(() => {
        handleSuccessModalClose();
      }, 2000);
    } catch (err: any) {
      // Fechar modal e mostrar alerta de erro
      setShowSuccessModal(false);
      setIsRegistering(false);
      let msg = 'Não foi possível criar a conta.';
      if (err && typeof err === 'object') {
        if (err.message) msg += ' ' + err.message;
        else if (err.response && err.response.data && typeof err.response.data === 'string') msg += ' ' + err.response.data;
        else if (err.response && err.response.data && err.response.data.message) msg += ' ' + err.response.data.message;
      }
      Alert.alert('Erro', msg);
    }
  };

  // Função para voltar e limpar dados
  const handleBack = async () => {
    setRole('');
    setInterest('');
    try {
      await AsyncStorage.setItem('register_cozinheiro', JSON.stringify({
        role: '',
        interest: '',
      }));
    } catch (e) {
      // Erro silencioso ao limpar AsyncStorage
    }
    router.replace('/register/register_segunda_etapa');
  };

  // Função para lidar com o sucesso do cadastro
  const handleSuccessModalClose = async () => {
    if (isClosingModal) return; // Previne múltiplos cliques
    
    setIsClosingModal(true);
    
    // Limpar dados salvos no AsyncStorage
    try {
      await AsyncStorage.multiRemove(['registerFirstStep', 'registerSecondStep']);
    } catch (e) {
      // Erro silencioso ao limpar dados
    }
    
    // Fechar modal primeiro
    setShowSuccessModal(false);
    setIsRegistering(false);
    
    // Usar setTimeout para garantir que o modal feche antes da navegação
    setTimeout(() => {
      setIsClosingModal(false); // Reset do estado
      router.replace('/(tabs)/home');
    }, 100);
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === "ios" ? "padding" : "height"} 
      style={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={handleBack}>
        <AntDesign name="left" size={30} color="#fff" />
      </TouchableOpacity>
      <View style={styles.innerContainer}>
        <Text style={styles.title}>Crie a sua conta</Text>
        <View style={styles.formContent}>
          <Text style={styles.inputLabel}>Qual é o seu cargo?</Text>
          <TouchableOpacity
            style={[
              styles.pickerWrapper, 
              isRoleInvalid && styles.errorBorder
            ]}
            onPress={() => setRoleOpen(true)}
            activeOpacity={1}
          >
            <View style={styles.customInputBox}>
              <Text style={[styles.customInputText, !role && styles.customInputPlaceholder]}>
                {role ?
                  {
                    cook: 'Cozinheiro',
                    assistant: 'Auxiliar',
                    chef: 'Chef',
                    garcom: 'Garçom',
                    confeiteiro: 'Confeiteiro',
                    outros: 'Outros',
                  }[role] : 'Selecione...'}
              </Text>
              {roleOpen ? (
                <MaterialIcons name="keyboard-arrow-up" size={24} color="#F5F5F5" />
              ) : (
                <MaterialIcons name="keyboard-arrow-down" size={24} color="#F5F5F5" />
              )}
            </View>
          </TouchableOpacity>
          <CustomSelect
            visible={roleOpen}
            onClose={() => setRoleOpen(false)}
            options={[
              { label: 'Cozinheiro', value: 'cook' },
              { label: 'Auxiliar', value: 'assistant' },
              { label: 'Chef', value: 'chef' },
              { label: 'Garçom', value: 'garcom' },
              { label: 'Confeiteiro', value: 'confeiteiro' },
              { label: 'Outros', value: 'outros' },
            ]}
            value={role}
            onSelect={v => { 
              setRole(v); 
              setIsRoleInvalid(false); 
              setIsRoleValid(validateRole(v));
            }}
            title="Qual é o seu cargo?"
          />

          <Text style={styles.inputLabel}>O que você busca?</Text>
          <TouchableOpacity
            style={[
              styles.pickerWrapper, 
              isInterestInvalid && styles.errorBorder
            ]}
            onPress={() => setInterestOpen(true)}
            activeOpacity={1}
          >
            <View style={styles.customInputBox}>
              <Text style={[styles.customInputText, !interest && styles.customInputPlaceholder]}>
                {interest ?
                  {
                    freela: 'Freelance',
                    fixo: 'Emprego fixo',
                    ambos: 'Ambos',
                  }[interest] : 'Selecione...'}
              </Text>
              {interestOpen ? (
                <MaterialIcons name="keyboard-arrow-up" size={24} color="#F5F5F5" />
              ) : (
                <MaterialIcons name="keyboard-arrow-down" size={24} color="#F5F5F5" />
              )}
            </View>
          </TouchableOpacity>
          <CustomSelect
            visible={interestOpen}
            onClose={() => setInterestOpen(false)}
            options={[
              { label: 'Freelance', value: 'freela' },
              { label: 'Emprego fixo', value: 'fixo' },
              { label: 'Ambos', value: 'ambos' },
            ]}
            value={interest}
            onSelect={v => { 
              setInterest(v); 
              setIsInterestInvalid(false); 
              setIsInterestValid(validateInterest(v));
            }}
            title="O que você busca?"
          />
        </View>
      </View>

      <View style={styles.bottomContainer}>
        <TouchableOpacity style={styles.button} onPress={handleAdvance}>
          <Text style={styles.buttonText}>Criar Conta</Text>
        </TouchableOpacity>
      </View>

      {showSuccessModal && !isClosingModal && (
        <SuccessModal
          visible={showSuccessModal}
          onClose={handleSuccessModalClose}
          title="Sucesso!"
          message="Conta criada com sucesso!"
          isLoading={isRegistering}
        />
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1E1E',
    paddingHorizontal: 24,
    paddingTop: 95,
    justifyContent: 'flex-start',
  },
  backButton: {
    position: 'absolute',
    top: 80,
    left: 20,
    zIndex: 2,
  },
  backImage: {
    width: 30,
    height: 25,
    resizeMode: 'contain',
  },
  innerContainer: {
    flex: 1,
    justifyContent: 'flex-start', 
    alignItems: 'stretch',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    alignSelf: 'center',
    marginTop: 28, // Subido para deixar o título mais próximo do topo
    marginBottom: 30,
    textAlign: 'center',
  },
  formContent: {
    flex: 1,
    justifyContent: 'flex-start',
    alignItems: 'center',
    width: '100%',
    marginTop: 60, 
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingHorizontal: 8,
  },
  radioText: {
    color: '#fff',
    fontSize: 16,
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
  bottomContainer: {
    position: 'absolute',
    bottom: 80,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  pickerWrapper: {
    backgroundColor: 'transparent',
    borderRadius: 10,
    marginBottom: 20,
    overflow: 'hidden',
    width: '100%',
    maxWidth: '100%',
    alignSelf: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  customInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2A2A2A',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 20,
    minHeight: 60,
    width: '100%',
    justifyContent: 'space-between',
  },
  customInputText: {
    color: '#F5F5F5',
    fontSize: 16,
    fontWeight: '400',
  },
  customInputPlaceholder: {
    color: 'rgba(245,245,245,0.5)',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContainer: {
    position: 'absolute',
    top: '30%',
    left: '8%',
    right: '8%',
    backgroundColor: '#232323',
    borderRadius: 16,
    padding: 24,
    zIndex: 10,
    maxHeight: '50%',
  },
  modalTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  modalSeparator: {
    width: '100%',
    height: 1,
    backgroundColor: 'rgba(245,245,245,0.15)',
    marginBottom: 12,
  },
  modalOption: {
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderRadius: 8,
    marginBottom: 6,
    backgroundColor: 'transparent',
  },
  modalOptionSelected: {
    backgroundColor: '#444',
  },
  modalOptionText: {
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
  },
  modalOptionTextSelected: {
    color: '#E76F51',
    fontWeight: 'bold',
  },
  inputLabel: {
    color: 'rgba(245,245,245,0.7)',
    fontSize: 15,
    fontWeight: '400',
    marginBottom: 8,
    marginLeft: 4,
    alignSelf: 'flex-start',
  },
  dropIcon: {
    width: 26,
    height: 26,
    marginLeft: 8,
    tintColor: '#F5F5F5',
  },
  errorBorder: {
    borderColor: 'rgb(255, 65, 65)',
  },
  validBorder: {
    borderColor: '#22c55e', // Verde quando válido
    borderWidth: 1,
  },
});
