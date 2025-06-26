import AntDesign from '@expo/vector-icons/AntDesign';
import FontAwesome6 from '@expo/vector-icons/FontAwesome6';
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
  const [birthDateError, setBirthDateError] = useState('');
  const [phoneError, setPhoneError] = useState('');

  // Estados de modais
  const [showBirthInfo, setShowBirthInfo] = useState(false);
  const [showPhoneInfo, setShowPhoneInfo] = useState(false);
  const [showRoleModal, setShowRoleModal] = useState(false);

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

  // Handlers
  const handleRolePress = (role: string) => {
    setSelectedRole(prev => (prev === role ? null : role));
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

    if (!cityValid) { setIsCityInvalid(true); hasError = true; } else { setIsCityInvalid(false); }
    if (!birthValid) { setIsBirthDateInvalid(true); setBirthDateError(birthError!); hasError = true; } else { setIsBirthDateInvalid(false); setBirthDateError(''); }
    if (!phoneValid) { setIsPhoneInvalid(true); setPhoneError(phoneErr!); hasError = true; } else { setIsPhoneInvalid(false); setPhoneError(''); }

    // Só mostra o modal se todos os campos obrigatórios estiverem válidos e o perfil não estiver selecionado
    if (cityValid && birthValid && phoneValid && !selectedRole) {
      setShowRoleModal(true);
      return;
    }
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
              style={[styles.input, isBirthDateInvalid && styles.errorBorder]}
              placeholder="data de nascimento:"
              value={birthDate}
              onChangeText={text => {
                setBirthDate(text);
                if (isBirthDateInvalid) setIsBirthDateInvalid(false);
                if (birthDateError) setBirthDateError('');
              }}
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
              style={[styles.input, isPhoneInvalid && styles.errorBorder]}
              placeholder="telefone:"
              value={phone}
              onChangeText={text => {
                setPhone(text);
                if (isPhoneInvalid) setIsPhoneInvalid(false);
                if (phoneError) setPhoneError('');
              }}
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
              style={[styles.input, isCityInvalid && styles.errorBorder]}
              placeholder="cidade:"
              value={city}
              onChangeText={text => {
                setCity(text);
                if (isCityInvalid) setIsCityInvalid(false);
              }}
              placeholderTextColor="rgba(245, 245, 245, 0.5)"
              autoCorrect={false}
            />
          </View>
        </View>

        {/* Seleção de perfil */}
        <Text style={styles.profileTitle}>Escolha um tipo de perfil:</Text>
        <View style={styles.roleContainer}>
          <TouchableOpacity style={styles.roleButton} onPress={() => handleRolePress('chef')}>
            <FontAwesome6 name="circle" size={24} color="#F5F5F5" solid={selectedRole === 'chef'} style={{marginRight: 16}} />
            <Text style={styles.roleText}>
              Sou um <Text style={{ color: '#E76F51', fontWeight: 'bold' }}>Chef</Text>
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.roleButton} onPress={() => handleRolePress('contratante')}>
            <FontAwesome6 name="circle" size={24} color="#F5F5F5" solid={selectedRole === 'contratante'} style={{marginRight: 16}} />
            <Text style={styles.roleText}>
              Sou um <Text style={{ color: '#E76F51', fontWeight: 'bold' }}>Contratante</Text>
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.roleButton} onPress={() => handleRolePress('estabelecimento')}>
            <FontAwesome6 name="circle" size={24} color="#F5F5F5" solid={selectedRole === 'estabelecimento'} style={{marginRight: 16}} />
            <Text style={styles.roleText}>
              Sou um <Text style={{ color: '#E76F51', fontWeight: 'bold' }}>Estabelecimento</Text>
            </Text>
          </TouchableOpacity>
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

      {/* Modal de seleção de perfil obrigatório */}
      <Modal
        visible={showRoleModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowRoleModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Selecione um perfil</Text>
            <Text style={styles.modalText}>É necessário escolher uma das três opções de perfil para continuar (Chef, Contratante ou Estabelecimento)</Text>
            <TouchableOpacity style={styles.closeModalButton} onPress={() => setShowRoleModal(false)}>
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
  inputInfoContainer: {
    width: '100%', 
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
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
  roleContainer: {
    width: '100%',
    alignItems: 'flex-start',
    marginTop: 25,
    marginBottom: 30,
  },
  roleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    width: '100%',
    paddingVertical: 10,
    borderRadius: 8,
    marginBottom: 1,
  },
  roleIcon: {
    width: 28,
    height: 28,
    marginRight: 16,
    resizeMode: 'contain',
  },
  roleText: {
    color: '#F5F5F5',
    fontSize: 17, 
    fontWeight: '500',
    textAlign: 'left', 
  },
  profileTitle: {
    fontSize: 17,
    color: '#F5F5F5',
    fontWeight: 'bold',
    marginBottom: 10,
    marginLeft: 2,
    textAlign: 'center', 
    marginTop: 24, 
  },
});