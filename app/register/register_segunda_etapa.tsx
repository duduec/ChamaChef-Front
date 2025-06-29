import AntDesign from '@expo/vector-icons/AntDesign';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useRouter } from 'expo-router';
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
import { TextInputMask } from 'react-native-masked-text';
import CustomSelect from '../../components/CustomSelect';

export default function RegisterSecondStepScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  // Estados dos campos
  const [city, setCity] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedRole, setSelectedRole] = useState<string | null>(null);

  // Estados de validação
  const [isCityInvalid, setIsCityInvalid] = useState(false);
  const [isBirthDateInvalid, setIsBirthDateInvalid] = useState(false);
  const [isPhoneInvalid, setIsPhoneInvalid] = useState(false);
  const [isRoleInvalid, setIsRoleInvalid] = useState(false);
  const [birthDateError, setBirthDateError] = useState('');
  const [phoneError, setPhoneError] = useState('');

  // Estados de validação positiva (bordas verdes)
  const [isCityValid, setIsCityValid] = useState(false);
  const [isBirthDateValid, setIsBirthDateValid] = useState(false);
  const [isPhoneValid, setIsPhoneValid] = useState(false);
  const [isRoleValid, setIsRoleValid] = useState(false);

  // Estados de foco
  const [cityFocused, setCityFocused] = useState(false);
  const [birthDateFocused, setBirthDateFocused] = useState(false);
  const [phoneFocused, setPhoneFocused] = useState(false);

  // Estados de modais
  const [showBirthInfo, setShowBirthInfo] = useState(false);
  const [showPhoneInfo, setShowPhoneInfo] = useState(false);
  const [showProfileInfo, setShowProfileInfo] = useState(false);
  const [roleSelectOpen, setRoleSelectOpen] = useState(false);

  // Funções de validação
  function isValidBirthDate(dateStr: string): string | null {
    if (!/^[0-9]{2}\/[0-9]{2}\/[0-9]{4}$/.test(dateStr)) return 'Formato inválido (DD/MM/AAAA)';
    const [day, month, year] = dateStr.split('/').map(Number);
    if (month < 1 || month > 12) return 'Mês inválido';
    if (day < 1 || day > 31) return 'Dia inválido';
    if (year > new Date().getFullYear()) return 'Ano futuro';
    const date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return 'Data inválida';
    const now = new Date();
    if (date > now) return 'Data futura não permitida';
    const age = now.getFullYear() - year - (now.getMonth() + 1 < month || (now.getMonth() + 1 === month && now.getDate() < day) ? 1 : 0);
    if (age < 18) return 'É necessário ter mais de 18 anos';
    if (age > 200) return 'Ano muito antigo';
    return null;
  }

  function isValidPhone(phone: string): string | null {
    if (!/^\(\d{2}\) \d{4,5}-\d{4}$/.test(phone)) return 'Telefone inválido (DDD e número)';
    return null;
  }

  // Funções de validação simples para bordas verdes
  const validateCity = (city: string) => {
    return city.trim().length >= 2;
  };

  const validateBirthDate = (dateStr: string) => {
    return isValidBirthDate(dateStr) === null;
  };

  // Função para validação em tempo real da data conforme o usuário digita
  const validateBirthDateInRealTime = (dateStr: string) => {
    if (!dateStr) return false;
    
    // Se tem pelo menos 2 caracteres, verifica o dia
    if (dateStr.length >= 2) {
      const dayPart = dateStr.substring(0, 2);
      const day = parseInt(dayPart);
      if (isNaN(day) || day < 1 || day > 31) return true; // Erro
    }
    
    // Se tem pelo menos 5 caracteres (DD/MM), verifica o mês
    if (dateStr.length >= 5) {
      const monthPart = dateStr.substring(3, 5);
      const month = parseInt(monthPart);
      if (isNaN(month) || month < 1 || month > 12) return true; // Erro
    }
    
    // Se tem a data completa (DD/MM/YYYY), faz validação completa
    if (dateStr.length === 10) {
      return isValidBirthDate(dateStr) !== null; // Erro se retornar uma mensagem de erro
    }
    
    return false; // Sem erro
  };

  // Função para validação em tempo real do telefone conforme o usuário digita
  const validatePhoneInRealTime = (phone: string) => {
    if (!phone) return false;
    
    // Se tem pelo menos 4 caracteres (DD), verifica o DDD
    if (phone.length >= 4) {
      const dddPart = phone.substring(1, 3); // Remove o "(" e pega os 2 dígitos
      const ddd = parseInt(dddPart);
      // DDDs válidos no Brasil (11-99, exceto alguns números específicos)
      if (isNaN(ddd) || ddd < 11 || ddd > 99) return true; // Erro
    }
    
    // Validação completa se o telefone estiver completamente preenchido
    if (phone.length >= 14) { // Formato mínimo: (XX) XXXX-XXXX
      return isValidPhone(phone) !== null; // Erro se retornar uma mensagem de erro
    }
    
    return false; // Sem erro
  };

  const validatePhone = (phone: string) => {
    return isValidPhone(phone) === null;
  };

  const validateRole = (role: string | null) => {
    return role !== null && role !== '';
  };

  // Handlers
  const handleRoleSelect = (role: string) => {
    setSelectedRole(role);
    setIsRoleInvalid(false);
    setIsRoleValid(validateRole(role));
  };

  const goToRolePage = () => {
    // Garante que name, email e password estão presentes
    const { name, email, password } = params;
    const allParams = {
      name,
      email,
      password,
      city,
      birthDate,
      phone,
    };
    if (selectedRole === 'chef') {
      router.push({
        pathname: '/register/cozinheiro',
        params: { ...allParams, userType: 'chef' }
      });
    } else if (selectedRole === 'contratante') {
      router.push({
        pathname: '/register/contratante',
        params: { ...allParams, userType: 'contratante' }
      });
    } else if (selectedRole === 'estabelecimento') {
      router.push({
        pathname: '/register/estabelecimento',
        params: { ...allParams, userType: 'estabelecimento' }
      });
    }
  };

  const handleBack = async () => {
    await saveSecondStepData();
    router.replace('/register/register');
  };

  // Persistência dos dados
  useEffect(() => {
    const loadSecondStepData = async () => {
      try {
        const saved = await AsyncStorage.getItem('registerSecondStep');
        if (saved) {
          const { city, birthDate, phone, selectedRole } = JSON.parse(saved);
          setCity(city || '');
          setBirthDate(birthDate || '');
          setPhone(phone || '');
          setSelectedRole(selectedRole || null);
          
          // Atualizar estados de validação
          if (city) setIsCityValid(validateCity(city));
          if (birthDate) setIsBirthDateValid(validateBirthDate(birthDate));
          if (phone) setIsPhoneValid(validatePhone(phone));
          if (selectedRole) setIsRoleValid(validateRole(selectedRole));
        }
      } catch (e) {}
    };
    loadSecondStepData();
  }, []);

  const saveSecondStepData = async () => {
    try {
      await AsyncStorage.setItem('registerSecondStep', JSON.stringify({ city, birthDate, phone, selectedRole }));
    } catch (e) {}
  };

  // Validação dos campos e navegação
  const validateFields = async () => {
    let hasError = false;
    setBirthDateError('');
    setPhoneError('');
    // Validação dos campos obrigatórios
    const cityValid = !!city;
    const birthError = isValidBirthDate(birthDate);
    const birthValid = !birthError;
    const phoneErr = isValidPhone(phone);
    const phoneValid = !phoneErr;
    const roleValid = !!selectedRole;

    if (!cityValid) { setIsCityInvalid(true); hasError = true; } else { setIsCityInvalid(false); }
    if (!birthValid) { setIsBirthDateInvalid(true); setBirthDateError(birthError!); hasError = true; } else { setIsBirthDateInvalid(false); setBirthDateError(''); }
    if (!phoneValid) { setIsPhoneInvalid(true); setPhoneError(phoneErr!); hasError = true; } else { setIsPhoneInvalid(false); setPhoneError(''); }
    if (!roleValid) { setIsRoleInvalid(true); hasError = true; } else { setIsRoleInvalid(false); }

    // Se houver qualquer erro, não faz nada além de mostrar as bordas vermelhas
    if (hasError) return;
    await saveSecondStepData();
    goToRolePage();
  };

  return (
    <View style={styles.container}>
      {/* Botão de voltar */}
      <TouchableOpacity style={styles.backButton} onPress={handleBack}>
        <AntDesign name="left" size={30} color="#fff" />
      </TouchableOpacity>

      <Text style={styles.title}>Crie a sua conta</Text>

      <ScrollView contentContainerStyle={styles.formContainer} showsVerticalScrollIndicator={false}>
        {/* Data de nascimento */}
        <View style={styles.inputWrapper}>
          <View style={styles.inputInfoContainer}>
            <TextInputMask
              type={'datetime'}
              options={{ format: 'DD/MM/YYYY' }}
              style={[
                styles.input,
                isBirthDateInvalid && styles.errorBorder,
                // Validação em tempo real - borda vermelha se valores inválidos
                validateBirthDateInRealTime(birthDate) && styles.errorBorder,
                birthDateFocused && !isBirthDateInvalid && !isBirthDateValid && !validateBirthDateInRealTime(birthDate) && styles.focusedBorder,
                isBirthDateValid && styles.validBorder
              ]}
              placeholder="data de nascimento:"
              value={birthDate}
              onChangeText={text => {
                setBirthDate(text);
                
                const isValid = validateBirthDate(text);
                setIsBirthDateValid(isValid);
                
                if (isBirthDateInvalid && isValid) setIsBirthDateInvalid(false);
                if (birthDateError) setBirthDateError('');
              }}
              onFocus={() => setBirthDateFocused(true)}
              onBlur={() => setBirthDateFocused(false)}
              placeholderTextColor="rgba(245, 245, 245, 0.5)"
              autoCorrect={false}
              keyboardType="numeric"
            />
            <TouchableOpacity style={styles.infoIcon} onPress={() => setShowBirthInfo(true)}>
              <AntDesign name="infocirlceo" size={20} color="#F5F5F5" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Telefone */}
        <View style={styles.inputWrapper}>
          <View style={styles.inputInfoContainer}>
            <TextInputMask
              type={'cel-phone'}
              options={{ maskType: 'BRL', withDDD: true, dddMask: '(99) ' }}
              style={[
                styles.input,
                isPhoneInvalid && styles.errorBorder,
                // Validação em tempo real - borda vermelha se DDD inválido
                validatePhoneInRealTime(phone) && styles.errorBorder,
                phoneFocused && !isPhoneInvalid && !isPhoneValid && !validatePhoneInRealTime(phone) && styles.focusedBorder,
                isPhoneValid && styles.validBorder
              ]}
              placeholder="telefone:"
              value={phone}
              onChangeText={text => {
                setPhone(text);
                
                const isValid = validatePhone(text);
                setIsPhoneValid(isValid);
                
                if (isPhoneInvalid && isValid) setIsPhoneInvalid(false);
                if (phoneError) setPhoneError('');
              }}
              onFocus={() => setPhoneFocused(true)}
              onBlur={() => setPhoneFocused(false)}
              placeholderTextColor="rgba(245, 245, 245, 0.5)"
              keyboardType="phone-pad"
              autoCorrect={false}
            />
            <TouchableOpacity style={styles.infoIcon} onPress={() => setShowPhoneInfo(true)}>
              <AntDesign name="infocirlceo" size={20} color="#F5F5F5" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Cidade */}
        <View style={styles.inputWrapper}>
          <View style={styles.inputInfoContainer}>
            <TextInput
              style={[
                styles.input,
                isCityInvalid && styles.errorBorder,
                cityFocused && !isCityInvalid && !isCityValid && styles.focusedBorder,
                isCityValid && styles.validBorder
              ]}
              placeholder="cidade:"
              value={city}
              onChangeText={text => {
                // Capitaliza a primeira letra de cada palavra
                const capitalizedText = text.replace(/\b\w/g, char => char.toUpperCase());
                setCity(capitalizedText);
                
                const isValid = validateCity(capitalizedText);
                setIsCityValid(isValid);
                
                if (isCityInvalid && isValid) setIsCityInvalid(false);
              }}
              onFocus={() => setCityFocused(true)}
              onBlur={() => setCityFocused(false)}
              placeholderTextColor="rgba(245, 245, 245, 0.5)"
              autoCorrect={false}
            />
          </View>
        </View>

        {/* Seleção de perfil */}
        <View style={[styles.inputWrapper, { marginTop: 10 }]}>
          <Text style={styles.inputLabel}>Tipo de perfil:</Text>
          <TouchableOpacity
            style={[
              styles.pickerWrapper, 
              isRoleInvalid && styles.errorBorder
            ]}
            onPress={() => setRoleSelectOpen(true)}
            activeOpacity={0.8}
          >
            <View style={styles.customInputBox}>
              <Text style={[styles.customInputText, !selectedRole && styles.customInputPlaceholder]}>
                {selectedRole ?
                  {
                    chef: 'Sou um Chef',
                    contratante: 'Sou um Contratante',
                    estabelecimento: 'Sou um Estabelecimento',
                  }[selectedRole] : 'Selecione...'}
              </Text>
              <View style={styles.inputIconsContainer}>
                <TouchableOpacity 
                  style={styles.profileInfoIcon} 
                  onPress={() => setShowProfileInfo(true)}
                >
                  <AntDesign name="infocirlceo" size={20} color="#F5F5F5" />
                </TouchableOpacity>
                {roleSelectOpen ? (
                  <MaterialIcons name="keyboard-arrow-up" size={24} color="#F5F5F5" />
                ) : (
                  <MaterialIcons name="keyboard-arrow-down" size={24} color="#F5F5F5" />
                )}
              </View>
            </View>
          </TouchableOpacity>
          <CustomSelect
            visible={roleSelectOpen}
            onClose={() => setRoleSelectOpen(false)}
            options={[
              { label: 'Chef', value: 'chef' },
              { label: 'Contratante', value: 'contratante' },
              { label: 'Estabelecimento', value: 'estabelecimento' },
            ]}
            value={selectedRole || ''}
            onSelect={handleRoleSelect}
            title="Escolha um tipo de perfil"
          />
        </View>
      </ScrollView>

      {/* Botão avançar */}
      <View style={styles.bottomContainer}>
        <TouchableOpacity style={styles.button} onPress={validateFields}>
          <Text style={styles.buttonText}>Avançar</Text>
        </TouchableOpacity>
      </View>

      {/* Modal Info Nascimento */}
      <Modal
        visible={showBirthInfo}
        transparent
        animationType="fade"
        onRequestClose={() => setShowBirthInfo(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              Requisitos para{"\n"}
              <Text style={{ color: '#E76F51' }}>Data de nascimento</Text>
            </Text>
            <Text style={styles.modalText}>
              • Ter no mínimo 18 anos{"\n"}
              • Data no formato DD/MM/AAAA
            </Text>
            <TouchableOpacity style={styles.closeModalButton} onPress={() => setShowBirthInfo(false)}>
              <Text style={styles.closeModalButtonText}>Fechar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal Info Telefone */}
      <Modal
        visible={showPhoneInfo}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPhoneInfo(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              Requisitos para{"\n"}
              <Text style={{ color: '#E76F51' }}>Telefone</Text>
            </Text>
            <Text style={styles.modalText}>• Informar DDD e número</Text>
            <TouchableOpacity style={styles.closeModalButton} onPress={() => setShowPhoneInfo(false)}>
              <Text style={styles.closeModalButtonText}>Fechar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal Info Tipos de Perfil */}
      <Modal
        visible={showProfileInfo}
        transparent
        animationType="fade"
        onRequestClose={() => setShowProfileInfo(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              Tipos de Perfil
            </Text>
            <View style={styles.profileInfoContainer}>
              <View style={styles.profileSection}>
                <Text style={styles.profileSubtitle}>Chef</Text>
                <Text style={styles.profileDescription}>
                  Para cozinheiros, garçons, confeiteiros e profissionais da culinária
                </Text>
              </View>
              
              <View style={styles.profileDivider} />
              
              <View style={styles.profileSection}>
                <Text style={styles.profileSubtitle}>Contratante</Text>
                <Text style={styles.profileDescription}>
                  Para pessoas que querem encontrar seu chef para festas, eventos e ocasiões especiais
                </Text>
              </View>
              
              <View style={styles.profileDivider} />
              
              <View style={styles.profileSection}>
                <Text style={styles.profileSubtitle}>Estabelecimento</Text>
                <Text style={styles.profileDescription}>
                  Para restaurantes, lanchonetes, padarias e outros negócios gastronômicos
                </Text>
              </View>
              
              <View style={styles.profileObservation}>
                <Text style={styles.profileObservationText}>
                  <Text style={styles.profileObservationBold}>Obs:</Text> Não será possível alterar o tipo de perfil após a criação da conta.
                </Text>
              </View>
            </View>
            <TouchableOpacity style={styles.closeModalButton} onPress={() => setShowProfileInfo(false)}>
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
    top: 80,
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
    marginTop: 20,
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
  buttonText: {
    color: '#000',
    fontSize: 18,
    fontWeight: 'bold',
  },
  inputInfoContainer: {
    width: '100%', 
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  infoIcon: {
    position: 'absolute',
    right: 16,
    top: '50%',
    transform: [{ translateY: -10 }],
    zIndex: 2,
    justifyContent: 'center',
    alignItems: 'center',
    height: 20,
  },
  infoIconImage: {
    width: 22,
    height: 22,
    resizeMode: 'contain',
    tintColor: '#F5F5F5',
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
    textAlign: 'center',
    alignSelf: 'center',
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
  errorText: {
    color: 'rgb(255, 65, 65)',
    fontSize: 15,
    marginTop: 4,
    marginLeft: 8,
    alignSelf: 'flex-start',
  },
  inputLabel: {
    color: 'rgba(245,245,245,0.7)',
    fontSize: 15,
    fontWeight: '400',
    marginBottom: 8,
    marginLeft: 4,
    alignSelf: 'flex-start',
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
  inputIconsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  profileInfoIcon: {
    justifyContent: 'center',
    alignItems: 'center',
    height: 20,
  },
  profileInfoContainer: {
    width: '100%',
    marginBottom: 24,
  },
  profileSection: {
    paddingVertical: 12,
  },
  profileSubtitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#E76F51',
    marginBottom: 8,
    textAlign: 'center',
  },
  profileDescription: {
    fontSize: 16,
    color: '#F5F5F5',
    lineHeight: 22,
    textAlign: 'center',
  },
  profileDivider: {
    height: 1,
    backgroundColor: 'rgba(245, 245, 245, 0.2)',
    marginVertical: 8,
    width: '100%',
  },
  profileObservation: {
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(245, 245, 245, 0.1)',
  },
  profileObservationText: {
    fontSize: 14,
    color: 'rgba(245, 245, 245, 0.8)',
    textAlign: 'center',
    lineHeight: 20,
  },
  profileObservationBold: {
    fontWeight: 'bold',
    color: '#E76F51',
  },
});