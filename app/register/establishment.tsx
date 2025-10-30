import AntDesign from '@expo/vector-icons/AntDesign';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import CustomSelect from '../../components/CustomSelect';
import SuccessModal from '../../components/SuccessModal';
import { useAuth } from '../../contexts/AuthContext';
import { registerUser } from '../../services/auth';

export default function EstabelecimentoScreen() {
  const [establishmentName, setEstablishmentName] = useState('');
  const [role, setRole] = useState('');
  const [interest, setInterest] = useState('');
  const [roleOpen, setRoleOpen] = useState(false);
  const [interestOpen, setInterestOpen] = useState(false);
  const [isRoleInvalid, setIsRoleInvalid] = useState(false);
  const [isInterestInvalid, setIsInterestInvalid] = useState(false);
  const [isNameInvalid, setIsNameInvalid] = useState(false);
  
  // Estados de validação positiva (bordas verdes)
  const [isRoleValid, setIsRoleValid] = useState(false);
  const [isInterestValid, setIsInterestValid] = useState(false);
  const [isNameValid, setIsNameValid] = useState(false);
  
  const [establishmentNameFocused, setEstablishmentNameFocused] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [isClosingModal, setIsClosingModal] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [showChefLoader, setShowChefLoader] = useState(false);
  const [chefExit, setChefExit] = useState(false);
  const chefTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const registerOutcomeRef = useRef<'pending' | 'success' | 'error'>('pending');
  const [chefMinTimerDone, setChefMinTimerDone] = useState(false);
  const [registerOutcome, setRegisterOutcome] = useState<'pending' | 'success' | 'error'>('pending');
  const [registerErrorText, setRegisterErrorText] = useState('');

  const router = useRouter();
  const { setGuest } = useAuth();
  const { name, email, phone, birthDate, password, userType, city } = useLocalSearchParams();

  // Sempre iniciar esta etapa zerada
  React.useEffect(() => {
    setEstablishmentName('');
    setRole('');
    setInterest('');
    setIsNameInvalid(false);
    setIsRoleInvalid(false);
    setIsInterestInvalid(false);
    setIsNameValid(false);
    setIsRoleValid(false);
    setIsInterestValid(false);
  }, []);

  // Funções de validação
  const validateEstablishmentName = (name: string) => {
    return name.trim().length >= 2;
  };

  const validateRole = (role: string) => {
    return role !== null && role !== '';
  };

  const validateInterest = (interest: string) => {
    return interest !== null && interest !== '';
  };

  const handleAdvance = async () => {
    let hasError = false;
    if (!establishmentName) { setIsNameInvalid(true); hasError = true; } else { setIsNameInvalid(false); }
    if (!role) { setIsRoleInvalid(true); hasError = true; } else { setIsRoleInvalid(false); }
    if (!interest) { setIsInterestInvalid(true); hasError = true; } else { setIsInterestInvalid(false); }
    if (hasError) return;
    
  // Abrir modal diretamente no loader do Chef e verificar em background
  setShowSuccessModal(true);
  setShowChefLoader(true);
  setIsRegistering(false);
  setChefExit(false);
  setChefMinTimerDone(false);
  setRegisterOutcome('pending');
  registerOutcomeRef.current = 'pending';
  setRegisterErrorText('');
  if (chefTimerRef.current) clearTimeout(chefTimerRef.current);
  chefTimerRef.current = setTimeout(() => {
    setChefMinTimerDone(true);
    if (registerOutcomeRef.current !== 'pending') {
      setChefExit(true);
    }
  }, 1000);
    
 try {
  const response = await registerUser({
    name: String(name),
    email: String(email),
    phone: String(phone),
    birthDate: String(birthDate),
    city: String(city),
    password: String(password),
    userType: String(userType),
    role,
    interest,
    establishmentName,
  });

  // ✅ Salvar userId e userType
  if (response?.user?.id) {
    await AsyncStorage.setItem('userId', response.user.id);
    await AsyncStorage.setItem('userType', String(userType));
  }
  setRegisterOutcome('success');
  registerOutcomeRef.current = 'success';
  if (chefMinTimerDone) {
    setChefExit(true);
  }
} catch (err: any) {
  let msg = 'Não foi possível criar a conta.';
  if (err?.message) msg += ' ' + err.message;
  else if (err?.response?.data?.message) msg += ' ' + err.response.data.message;
  setRegisterErrorText(msg);
  setRegisterOutcome('error');
  registerOutcomeRef.current = 'error';
  if (chefMinTimerDone) {
    setChefExit(true);
  }
}
  }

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
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <TouchableOpacity style={styles.backButton} onPress={() => router.replace('/register/register_second_step')}>
        <AntDesign name="left" size={30} color="#fff" />
      </TouchableOpacity>
      <View style={styles.innerContainer}>
        <Text style={styles.title}>Crie a sua conta</Text>
        <View style={styles.formContent}>
          <Text style={styles.inputLabel}>Nome do estabelecimento</Text>
          <TextInput
            style={[
              styles.input, 
              isNameInvalid && styles.errorBorder,
              establishmentNameFocused && !isNameInvalid && !isNameValid && styles.focusedBorder,
              isNameValid && styles.validBorder
            ]}
            placeholder="Digite o nome do estabelecimento"
            placeholderTextColor="#999"
            value={establishmentName}
            onChangeText={t => { 
              // Capitaliza a primeira letra de cada palavra
              const capitalizedText = t.replace(/\b\w/g, char => char.toUpperCase());
              setEstablishmentName(capitalizedText); 
              
              const isValid = validateEstablishmentName(capitalizedText);
              setIsNameValid(isValid);
              
              if (isNameInvalid && isValid) setIsNameInvalid(false); 
            }}
            onFocus={() => setEstablishmentNameFocused(true)}
            onBlur={() => setEstablishmentNameFocused(false)}
          />
          <Text style={styles.inputLabel}>Qual profissional você procura?</Text>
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
            title="Qual profissional você procura?"
            centerModal={true}
            showSeparators={true}
            autoCloseOnSelectDelayMs={500}
          />
          <Text style={styles.inputLabel}>Qual emprego você oferece?</Text>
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
            title="Qual emprego você oferece?"
            centerModal={true}
            showSeparators={true}
            autoCloseOnSelectDelayMs={500}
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
          title={showChefLoader ? '' : (isRegistering ? 'Verificando...' : '')}
          message={''}
          isLoading={showChefLoader ? false : isRegistering}
          successVariant={undefined}
          successLogoSource={require('../../assets/images/Chef.png')}
          loaderVariant={showChefLoader ? 'chefLoader' : undefined}
          loaderShouldExit={chefExit}
          onLoaderExitComplete={() => {
            if (chefTimerRef.current) {
              clearTimeout(chefTimerRef.current);
              chefTimerRef.current = null;
            }
            setShowChefLoader(false);
            setShowSuccessModal(false);
            setChefExit(false);
            if (registerOutcome === 'success') {
              setGuest(false);
              try { AsyncStorage.multiRemove(['registerFirstStep', 'registerSecondStep']); } catch {}
              router.replace('/(tabs)/home');
            } else {
              Alert.alert('Erro', registerErrorText || 'Não foi possível criar a conta.');
            }
          }}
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
    marginTop: 28,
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
  inputLabel: {
    color: 'rgba(245,245,245,0.7)',
    fontSize: 15,
    fontWeight: '400',
    marginBottom: 8,
    marginLeft: 4,
    alignSelf: 'flex-start',
  },
  input: {
    backgroundColor: '#2A2A2A',
    color: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 20,
    borderRadius: 10,
    marginBottom: 20,
    fontSize: 16,
    width: '100%',
    borderWidth: 1.5,
    borderColor: 'transparent',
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
  dropIcon: {
    width: 26,
    height: 26,
    marginLeft: 8,
    tintColor: '#F5F5F5',
  },
  errorBorder: {
    borderColor: 'rgb(255, 65, 65)',
  },
  focusedBorder: {
    borderColor: '#F5F5F5',
    borderWidth: 1.5,
  },
  validBorder: {
    borderColor: '#22c55e', 
    borderWidth: 1,
  },
});
