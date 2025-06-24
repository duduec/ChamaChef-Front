import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    Image, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View
} from 'react-native';
import { TextInputMask } from 'react-native-masked-text';

export default function RegisterSecondStepScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  // Se quiser receber os dados da etapa anterior:
  // const { name, email, password } = params;

  // Campos da segunda etapa
  const [city, setCity] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [phone, setPhone] = useState('');

  const [isCityInvalid, setIsCityInvalid] = useState(false);
  const [isBirthDateInvalid, setIsBirthDateInvalid] = useState(false);
  const [isPhoneInvalid, setIsPhoneInvalid] = useState(false);

  const [showBirthInfo, setShowBirthInfo] = useState(false);
  const [showPhoneInfo, setShowPhoneInfo] = useState(false);
  const [showRoleModal, setShowRoleModal] = useState(false);

  const [birthDateError, setBirthDateError] = useState('');
  const [phoneError, setPhoneError] = useState('');

  const [selectedRole, setSelectedRole] = useState<string | null>(null);

  function isValidBirthDate(dateStr: string): string | null {
    // Formato DD/MM/AAAA
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) return 'Formato inválido (DD/MM/AAAA)';
    const [day, month, year] = dateStr.split('/').map(Number);
    if (month < 1 || month > 12) return 'Mês inválido';
    if (day < 1 || day > 31) return 'Dia inválido';
    if (year > new Date().getFullYear()) return 'Ano futuro';
    // Checa se a data existe
    const date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return 'Data inválida';
    // Não pode ser data futura
    const now = new Date();
    if (date > now) return 'Data futura não permitida';
    // Idade
    const age = now.getFullYear() - year - (now.getMonth() + 1 < month || (now.getMonth() + 1 === month && now.getDate() < day) ? 1 : 0);
    if (age < 18) return 'É necessário ter mais de 18 anos';
    if (age > 200) return 'Ano muito antigo';
    return null;
  }

  function isValidPhone(phone: string): string | null {
    // Aceita formato (99) 99999-9999 ou (99) 9999-9999
    if (!/^\(\d{2}\) \d{4,5}-\d{4}$/.test(phone)) return 'Telefone inválido (DDD e número)';
    return null;
  }

  const handleRolePress = (role: string) => {
    setSelectedRole(prev => (prev === role ? null : role));
  };

  const goToRolePage = () => {
    if (selectedRole === 'chef') {
      router.push('/register/cozinheiro');
    } else if (selectedRole === 'contratante') {
      router.push('/register/contratante');
    } else if (selectedRole === 'estabelecimento') {
      router.push('/register/estabelecimento');
    }
  };

  // Carregar dados da primeira etapa ao montar
  useEffect(() => {
    const loadFirstStepData = async () => {
      try {
        const savedData = await AsyncStorage.getItem('registerForm');
        if (savedData) {
          const { name, email, password } = JSON.parse(savedData);
          // Se quiser, pode usar esses dados aqui ou passar para o backend junto com os dados desta etapa
          // Exemplo: setName(name), etc. (mas normalmente só precisa na finalização)
        }
      } catch (e) {
        // erro ao carregar dados
      }
    };
    loadFirstStepData();
  }, []);

  // Salvar dados da segunda etapa ao avançar
  const saveSecondStepData = async () => {
    try {
      await AsyncStorage.setItem('registerSecondStep', JSON.stringify({ city, birthDate, phone, selectedRole }));
    } catch (e) {
      // erro ao salvar dados
    }
  };

  // Carregar dados da segunda etapa ao montar (para persistência ao voltar)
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

  const validateFields = async () => {
    let hasError = false;
    setBirthDateError('');
    setPhoneError('');
    if (!city) { setIsCityInvalid(true); hasError = true; } else { setIsCityInvalid(false); }
    // Validação nascimento
    const birthError = isValidBirthDate(birthDate);
    if (birthError) { setIsBirthDateInvalid(true); setBirthDateError(birthError); hasError = true; } else { setIsBirthDateInvalid(false); setBirthDateError(''); }
    // Validação telefone
    const phoneErr = isValidPhone(phone);
    if (phoneErr) { setIsPhoneInvalid(true); setPhoneError(phoneErr); hasError = true; } else { setIsPhoneInvalid(false); setPhoneError(''); }
    if (!selectedRole) {
      setShowRoleModal(true);
      hasError = true;
    }
    if (hasError) return;
    await saveSecondStepData();
    goToRolePage();
  };

  // Função para limpar os dados do cadastro ao sair (remover apenas se for para o login)
  // Removida a chamada para clearRegisterData do botão de voltar para register primeira etapa

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={async () => {
        await saveSecondStepData();
        router.replace('/register/register');
      }}>
        <Image source={require('../../assets/icons/Voltar.png')} style={styles.backImage} />
      </TouchableOpacity>
      <Text style={styles.title}>Segunda etapa do cadastro</Text>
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
              onChangeText={(text) => setBirthDate(text)}
              placeholderTextColor="rgba(245, 245, 245, 0.5)"
              autoCorrect={false}
              keyboardType="numeric"
            />
            <TouchableOpacity style={styles.infoIcon} onPress={() => setShowBirthInfo(true)}>
              <Image source={require('../../assets/icons/Info.png')} style={styles.infoIconImage} />
            </TouchableOpacity>
          </View>
        </View>
        {/* Telefone */}
        <View style={styles.inputWrapper}>
          <View style={styles.inputInfoContainer}>
            <TextInputMask
              type={'cel-phone'}
              options={{
                maskType: 'BRL',
                withDDD: true,
                dddMask: '(99) '
              }}
              style={[styles.input, isPhoneInvalid && styles.errorBorder]}
              placeholder="telefone:"
              value={phone}
              onChangeText={(text) => setPhone(text)}
              placeholderTextColor="rgba(245, 245, 245, 0.5)"
              keyboardType="phone-pad"
              autoCorrect={false}
            />
            <TouchableOpacity style={styles.infoIcon} onPress={() => setShowPhoneInfo(true)}>
              <Image source={require('../../assets/icons/Info.png')} style={styles.infoIconImage} />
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
              onChangeText={(text) => setCity(text)}
              placeholderTextColor="rgba(245, 245, 245, 0.5)"
              autoCorrect={false}
            />
          </View>
        </View>
        {/* Seleção de perfil */}
        <View style={styles.roleContainer}>
          <TouchableOpacity style={styles.roleButton} onPress={() => handleRolePress('chef')}>
            <Image source={selectedRole === 'chef' ? require('../../assets/icons/Circuloativo.png') : require('../../assets/icons/Circulo.png')} style={styles.roleIcon} />
            <Text style={styles.roleText}>Sou um chef</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.roleButton} onPress={() => handleRolePress('contratante')}>
            <Image source={selectedRole === 'contratante' ? require('../../assets/icons/Circuloativo.png') : require('../../assets/icons/Circulo.png')} style={styles.roleIcon} />
            <Text style={styles.roleText}>Sou um contratante</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.roleButton} onPress={() => handleRolePress('estabelecimento')}>
            <Image source={selectedRole === 'estabelecimento' ? require('../../assets/icons/Circuloativo.png') : require('../../assets/icons/Circulo.png')} style={styles.roleIcon} />
            <Text style={styles.roleText}>Sou um estabelecimento</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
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
            <Text style={styles.modalTitle}>Requisitos para data de nascimento</Text>
            <Text style={styles.modalText}>
              • Ter 18 anos ou mais{"\n"}
              • Data no formato DD/MM/AAAA{"\n"}
              • Não pode ser uma data futura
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
            <Text style={styles.modalTitle}>Requisitos para telefone</Text>
            <Text style={styles.modalText}>
              • Informar DDD e número
            </Text>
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
    marginTop: 5,
    marginBottom: 80,
  },
  formContainer: {
    paddingBottom: 120,
    alignItems: 'center',
  },
  inputWrapper: {
    position: 'relative',
    width: '100%',
    alignItems: 'center',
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
    marginBottom: 40,
  },
  buttonText: {
    color: '#000',
    fontSize: 18,
    fontWeight: 'bold',
  },
  inputInfoContainer: {
    width: '90%',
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
    textAlign: 'center', // alterado para centralizar
    alignSelf: 'center', // alterado para centralizar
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
    alignItems: 'center',
    marginTop: 25, // aumenta o distanciamento do input acima
    marginBottom: 30,
  },
  roleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '90%',
    paddingVertical: 10,
    borderRadius: 8,
    marginBottom: 1, // mais próximo entre eles
    // backgroundColor removido
  },
  roleIcon: {
    width: 28,
    height: 28,
    marginRight: 16,
    resizeMode: 'contain',
  },
  roleText: {
    color: '#F5F5F5',
    fontSize: 18, // fonte maior
    fontWeight: '500',
  },
});
