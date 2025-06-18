import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { TextInputMask } from 'react-native-masked-text';

export default function RegisterStartScreen() {
  // States principais
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [city, setCity] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [userType, setUserType] = useState<'chef' | 'recruiter' | 'establishment' | undefined>(undefined);

  // States de validação
  const [isCityInvalid, setIsCityInvalid] = useState(false);
  const [isPhoneInvalid, setIsPhoneInvalid] = useState(false);
  const [isDateInvalid, setIsDateInvalid] = useState(false);
  const [isPasswordInvalid, setIsPasswordInvalid] = useState(false);
  const [isConfirmPasswordInvalid, setIsConfirmPasswordInvalid] = useState(false);
  const [isNameInvalid, setIsNameInvalid] = useState(false);
  const [isEmailInvalid, setIsEmailInvalid] = useState(false);

  // States de UI
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isConfirmPasswordVisible, setIsConfirmPasswordVisible] = useState(false);
  const [isPasswordRequirementsVisible, setIsPasswordRequirementsVisible] = useState(false);
  const [isConfirmPasswordRequirementsVisible, setIsConfirmPasswordRequirementsVisible] = useState(false);
  const [isBirthDateInfoVisible, setIsBirthDateInfoVisible] = useState(false); // NOVO: controle do modal de info da idade

  const router = useRouter();

  // Função auxiliar para validar data de nascimento e idade mínima
  const isValidBirthDate = (dateString: string): boolean => {
    if (!/^[0-9]{2}\/[0-9]{2}\/[0-9]{4}$/.test(dateString)) return false;
    const [day, month, year] = dateString.split('/').map(Number);
    const currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);
    const minValidYear = currentDate.getFullYear() - 200;
    const birthDateObj = new Date(year, month - 1, day);
    birthDateObj.setHours(0, 0, 0, 0);
    if (
      birthDateObj.getFullYear() !== year ||
      birthDateObj.getMonth() + 1 !== month ||
      birthDateObj.getDate() !== day
    ) return false;
    if (year < minValidYear) return false;
    if (birthDateObj > currentDate) return false;
    // Verifica se tem pelo menos 18 anos
    const age = currentDate.getFullYear() - year - (currentDate.getMonth() + 1 < month || (currentDate.getMonth() + 1 === month && currentDate.getDate() < day) ? 1 : 0);
    if (age < 18) return false;
    return true;
  };

  // Validação ao sair do campo
  const validateFieldOnBlur = (field: string, value: string) => {
    let isValid = true;
    switch (field) {
      case 'name':
        isValid = !!value;
        setIsNameInvalid(!isValid);
        break;
      case 'email':
        isValid = !!value && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
        setIsEmailInvalid(!isValid);
        break;
      case 'phone':
        isValid = value.replace(/\D/g, '').length >= 10;
        setIsPhoneInvalid(!isValid);
        break;
      case 'birthDate':
        isValid = isValidBirthDate(value);
        setIsDateInvalid(!isValid);
        break;
      case 'city':
        isValid = !!value;
        setIsCityInvalid(!isValid);
        break;
      case 'password':
        isValid = !!value && /\d/.test(value) && /[A-Z]/.test(value) && /[!@#$%^&*()_+]/.test(value) && value.length >= 8;
        setIsPasswordInvalid(!isValid);
        break;
      case 'confirmPassword':
        isValid = !!value && value === password;
        setIsConfirmPasswordInvalid(!isValid);
        break;
      default:
        break;
    }
  };

  // Handler do botão avançar
  const handleAdvance = () => {
    let hasError = false;
    if (!name) { setIsNameInvalid(true); hasError = true; } else { setIsNameInvalid(false); }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setIsEmailInvalid(true); hasError = true; } else { setIsEmailInvalid(false); }
    if (!phone || phone.replace(/\D/g, '').length < 10) { setIsPhoneInvalid(true); hasError = true; } else { setIsPhoneInvalid(false); }
    if (!birthDate || !isValidBirthDate(birthDate)) { setIsDateInvalid(true); hasError = true; } else { setIsDateInvalid(false); }
    if (!city) { setIsCityInvalid(true); hasError = true; } else { setIsCityInvalid(false); }
    if (!password || !/\d/.test(password) || !/[A-Z]/.test(password) || !/[!@#$%^&*()_+]/.test(password) || password.length < 8) { setIsPasswordInvalid(true); hasError = true; } else { setIsPasswordInvalid(false); }
    if (!confirmPassword || confirmPassword !== password) { setIsConfirmPasswordInvalid(true); hasError = true; } else { setIsConfirmPasswordInvalid(false); }
    if (hasError) return;
  if (!userType) {
    alert('Por favor, selecione o tipo de usuário (Chef, Contratante ou Estabelecimento)');
    return;
  }
  const data = { name, email, phone, birthDate, city, password, userType };
  if (userType === 'chef') {
    router.push({ pathname: '/register/cozinheiro', params: data });
  } else if (userType === 'recruiter') {
    router.push({ pathname: '/register/contratante', params: data });
  } else if (userType === 'establishment') {
    router.push({ pathname: '/register/estabelecimento', params: data }); 
  }
};

  // Limpa erro ao focar
  const handleFocus = (field: string) => {
    if (field === 'name') setIsNameInvalid(false);
    if (field === 'email') setIsEmailInvalid(false);
    if (field === 'phone') setIsPhoneInvalid(false);
    if (field === 'birthDate') setIsDateInvalid(false);
    if (field === 'city') setIsCityInvalid(false);
    if (field === 'password') setIsPasswordInvalid(false);
    if (field === 'confirmPassword') setIsConfirmPasswordInvalid(false);
  };

  // Seleção de tipo de usuário
  const handleUserTypeSelect = (type: 'chef' | 'recruiter' | 'establishment') => {
    setUserType(prev => (prev === type ? undefined : type));
  };

  // Modais
  const PasswordRequirementsModal = () => (
    <Modal
      animationType="fade"
      transparent={true}
      visible={isPasswordRequirementsVisible}
      onRequestClose={() => setIsPasswordRequirementsVisible(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <Text style={[styles.passwordRequirement, styles.centeredText, { fontWeight: 'bold', marginBottom: 15, fontSize: 20 }]}>A senha deve ter</Text>
          <Text style={styles.passwordRequirement}>- Pelo menos 8 caracteres</Text>
          <Text style={styles.passwordRequirement}>- Um número</Text>
          <Text style={styles.passwordRequirement}>- Uma letra maiúscula</Text>
          <Text style={styles.passwordRequirement}>- Um caractere especial (ex: @, #, $, etc.)</Text>
          <TouchableOpacity style={styles.closeButton} onPress={() => setIsPasswordRequirementsVisible(false)}>
            <Text style={styles.closeButtonText}>Fechar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  const ConfirmPasswordModal = () => (
    <Modal
      animationType="fade"
      transparent={true}
      visible={isConfirmPasswordRequirementsVisible}
      onRequestClose={() => setIsConfirmPasswordRequirementsVisible(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <Text style={[styles.passwordRequirement, styles.centeredText, { fontWeight: 'bold', marginBottom: 15, fontSize: 20 }]}>Confirmação de senha</Text>
          <Text style={[styles.passwordRequirement, styles.centeredText]}>Certifique-se de que a senha digitada seja idêntica à anterior</Text>
          <Text style={[styles.passwordRequirement, styles.centeredText]}>Ambas devem seguir os mesmos requisitos</Text>
          <TouchableOpacity style={styles.closeButton} onPress={() => setIsConfirmPasswordRequirementsVisible(false)}>
            <Text style={styles.closeButtonText}>Fechar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  // Modal de requisitos para data de nascimento
  const BirthDateInfoModal = () => (
    <Modal
      animationType="fade"
      transparent={true}
      visible={isBirthDateInfoVisible}
      onRequestClose={() => setIsBirthDateInfoVisible(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <Text style={[styles.passwordRequirement, styles.centeredText, { fontWeight: 'bold', marginBottom: 15, fontSize: 20 }]}>Requisitos</Text>
          <Text style={styles.passwordRequirement}>- Você deve ter pelo menos 18 anos</Text>
          <Text style={styles.passwordRequirement}>- Informe no formato DD/MM/AAAA</Text>
          <Text style={styles.passwordRequirement}>- Não são aceitas datas futuras ou inválidas.</Text>
          <TouchableOpacity style={styles.closeButton} onPress={() => setIsBirthDateInfoVisible(false)}>
            <Text style={styles.closeButtonText}>Fechar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={() => router.replace('/login')}>
        <Image source={require('../../assets/icons/Voltar.png')} style={styles.backImage} />
      </TouchableOpacity>
      <Text style={styles.title}>Crie a sua conta</Text>
      <ScrollView contentContainerStyle={styles.formContainer} showsVerticalScrollIndicator={false}>
        {/* Campo Nome */}
        <View style={styles.inputWrapper}>
          <TextInput
            style={[styles.input, isNameInvalid && styles.errorBorder]}
            placeholder="nome completo:"
            value={name}
            onChangeText={(text) => { setName(text); setIsNameInvalid(false); }}
            onFocus={() => handleFocus('name')}
            onBlur={() => validateFieldOnBlur('name', name)}
            placeholderTextColor="rgba(245, 245, 245, 0.5)"
            textContentType="name"
            autoComplete="name"
            autoCorrect={false}
            spellCheck={false}
          />
          {isNameInvalid && (
            <Image source={require('../../assets/icons/Erro.png')} style={styles.errorIcon} />
          )}
        </View>
        {/* Campo Email */}
        <View style={styles.inputWrapper}>
          <TextInput
            style={[styles.input, isEmailInvalid && styles.errorBorder]}
            placeholder="email:"
            keyboardType="email-address"
            value={email}
            onChangeText={(text) => { setEmail(text); setIsEmailInvalid(false); }}
            onFocus={() => handleFocus('email')}
            onBlur={() => validateFieldOnBlur('email', email)}
            placeholderTextColor="rgba(245, 245, 245, 0.5)"
            textContentType="emailAddress"
            autoComplete="email"
            autoCorrect={false}
            spellCheck={false}
            autoCapitalize={"none"}
          />
          {isEmailInvalid && (
            <Image source={require('../../assets/icons/Erro.png')} style={styles.errorIcon} />
          )}
        </View>
        {/* Campo Telefone */}
        <View style={styles.inputWrapper}>
          <TextInputMask
            type={'cel-phone'}
            options={{ maskType: 'BRL', withDDD: true, dddMask: '(99) ' }}
            style={[styles.input, isPhoneInvalid && styles.errorBorder]}
            placeholder="número de telefone:"
            placeholderTextColor="rgba(245, 245, 245, 0.5)"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={(text) => { setPhone(text); setIsPhoneInvalid(false); }}
            onFocus={() => handleFocus('phone')}
            onBlur={() => validateFieldOnBlur('phone', phone)}
            textContentType="telephoneNumber"
            autoComplete="tel"
          />
          {isPhoneInvalid && (
            <Image source={require('../../assets/icons/Erro.png')} style={styles.errorIcon} />
          )}
        </View>
        {/* Campo Data de Nascimento */}
        <View style={styles.inputWrapper}>
          <TextInputMask
            type={'datetime'}
            options={{ format: 'DD/MM/YYYY' }}
            value={birthDate}
            onChangeText={(text) => { setBirthDate(text); setIsDateInvalid(false); }}
            style={[styles.input, isDateInvalid && styles.errorBorder]}
            placeholder="data de nascimento:"
            placeholderTextColor="rgba(245, 245, 245, 0.5)"
            keyboardType="numeric"
            onFocus={() => handleFocus('birthDate')}
            onBlur={() => validateFieldOnBlur('birthDate', birthDate)}
            textContentType="dateTime"
            autoComplete="off"
          />
          {isDateInvalid && (
            <Image source={require('../../assets/icons/Erro.png')} style={styles.birthDateErrorIcon} />
          )}
          <TouchableOpacity style={styles.birthDateInfoIcon} onPress={() => setIsBirthDateInfoVisible(true)}>
            <Image source={require('../../assets/icons/Info.png')} style={styles.infoIconImage} />
          </TouchableOpacity>
        </View>
        {/* Campo Cidade */}
        <View style={styles.inputWrapper}>
          <TextInput
            style={[styles.input, isCityInvalid && styles.errorBorder]}
            placeholder="cidade:"
            value={city}
            onChangeText={(text) => { setCity(text); setIsCityInvalid(false); }}
            onFocus={() => handleFocus('city')}
            onBlur={() => validateFieldOnBlur('city', city)}
            placeholderTextColor="rgba(245, 245, 245, 0.5)"
            textContentType="addressCity"
            autoComplete="off"
            autoCorrect={false}
            spellCheck={false}
          />
          {isCityInvalid && (
            <Image source={require('../../assets/icons/Erro.png')} style={styles.errorIcon} />
          )}
        </View>
        {/* Campo Senha */}
        <View style={styles.passwordContainer}>
          <TextInput
            style={[styles.passwordInput, isPasswordInvalid && styles.errorBorder]}
            placeholder="senha:"
            secureTextEntry={!isPasswordVisible}
            value={password}
            onChangeText={(text) => { setPassword(text); setIsPasswordInvalid(false); }}
            onFocus={() => handleFocus('password')}
            onBlur={() => validateFieldOnBlur('password', password)}
            placeholderTextColor="rgba(245, 245, 245, 0.5)"
            textContentType="newPassword"
            autoComplete="new-password"
            autoCorrect={false}
            spellCheck={false}
          />
          {isPasswordInvalid && (
            <Image source={require('../../assets/icons/Erro.png')} style={styles.passwordErrorIcon} />
          )}
          <TouchableOpacity style={styles.eyeIcon} onPress={() => setIsPasswordVisible(!isPasswordVisible)}>
            <Image
              source={isPasswordVisible ? require('../../assets/icons/Olhoaberto.png') : require('../../assets/icons/Olhofechado.png')}
              style={styles.eyeIconImage}
            />
          </TouchableOpacity>
          <TouchableOpacity style={styles.infoIcon} onPress={() => setIsPasswordRequirementsVisible(true)}>
            <Image source={require('../../assets/icons/Info.png')} style={styles.infoIconImage} />
          </TouchableOpacity>
        </View>
        {/* Campo Confirmar Senha */}
        <View style={styles.passwordContainer}>
          <TextInput
            style={[styles.passwordInput, isConfirmPasswordInvalid && styles.errorBorder]}
            placeholder="confirmar senha:"
            secureTextEntry={!isConfirmPasswordVisible}
            value={confirmPassword}
            onChangeText={(text) => { setConfirmPassword(text); setIsConfirmPasswordInvalid(false); }}
            onFocus={() => handleFocus('confirmPassword')}
            onBlur={() => validateFieldOnBlur('confirmPassword', confirmPassword)}
            placeholderTextColor="rgba(245, 245, 245, 0.5)"
            textContentType="newPassword"
            autoComplete="new-password"
            autoCorrect={false}
            spellCheck={false}
          />
          {isConfirmPasswordInvalid && (
            <Image source={require('../../assets/icons/Erro.png')} style={styles.passwordErrorIcon} />
          )}
          <TouchableOpacity style={styles.eyeIcon} onPress={() => setIsConfirmPasswordVisible(!isConfirmPasswordVisible)}>
            <Image
              source={isConfirmPasswordVisible ? require('../../assets/icons/Olhoaberto.png') : require('../../assets/icons/Olhofechado.png')}
              style={styles.eyeIconImage}
            />
          </TouchableOpacity>
          <TouchableOpacity style={styles.infoIcon} onPress={() => setIsConfirmPasswordRequirementsVisible(true)}>
            <Image source={require('../../assets/icons/Info.png')} style={styles.infoIconImage} />
          </TouchableOpacity>
          <ConfirmPasswordModal />
        </View>
        {/* Seleção de tipo de usuário */}
        <View style={styles.radioContainer}>
          {['chef', 'recruiter', 'establishment'].map((type) => (
            <TouchableOpacity
              key={type}
              style={styles.radioOption}
              onPress={() => handleUserTypeSelect(type as any)}
            >
              <Image
                source={userType === type ? require('../../assets/icons/Circuloativo.png') : require('../../assets/icons/Circulo.png')}
                style={styles.radioImage}
              />
              <Text style={styles.radioText}>
                {type === 'chef' ? 'Sou um chef' : type === 'recruiter' ? 'Sou um contratante' : 'Sou um estabelecimento'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
      <View style={styles.bottomContainer}>
        <TouchableOpacity style={styles.button} onPress={handleAdvance}>
          <Text style={styles.buttonText}>Avançar</Text>
        </TouchableOpacity>
      </View>
      <PasswordRequirementsModal />
      <BirthDateInfoModal />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1E1E',
    paddingHorizontal: 24,
    paddingTop: 80, // de 70 para 40
  },
  backButton: {
    position: 'absolute',
    top: 70,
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
    marginTop: 10, // de 30 para 10
    marginBottom: 30,
  },
  formContainer: {
    paddingBottom: 120,
    alignItems: 'center',
  },
  inputWrapper: {
    position: 'relative',
    width: '90%',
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
    borderWidth: 1,
  },
  errorIcon: {
    position: 'absolute',
    right: 15,
    top: '50%',
    transform: [{ translateY: -12 }],
    width: 24,
    height: 24,
    resizeMode: 'contain',
    tintColor: 'rgb(255, 65, 65)',
  },
  passwordInput: {
    width: '100%',
    backgroundColor: '#2A2A2A',
    paddingVertical: 20,
    paddingHorizontal: 16,
    borderRadius: 10,
    fontSize: 16,
    color: '#F5F5F5',
    borderWidth: 1,
    borderColor: 'transparent',
    paddingRight: 110,
  },
  passwordContainer: {
    position: 'relative',
    width: '90%',
    marginBottom: 15,
  },
  passwordErrorIcon: {
    position: 'absolute',
    right: 85,
    top: '50%',
    transform: [{ translateY: -12 }],
    width: 24,
    height: 24,
    resizeMode: 'contain',
    tintColor: 'rgb(255, 65, 65)',
  },
  eyeIcon: {
    position: 'absolute',
    right: 45,
    top: '50%',
    transform: [{ translateY: -12 }],
  },
  eyeIconConfirm: {
  position: 'absolute',
  right: 15,
  top: '50%',
  transform: [{ translateY: -12 }],
  },
  eyeIconImage: {
    width: 24,
    height: 24,
    resizeMode: 'contain',
  },
  infoIcon: {
    position: 'absolute',
    right: 10,
    top: '50%',
    transform: [{ translateY: -10 }],
  },
  infoIconImage: {
    width: 20,
    height: 20,
    resizeMode: 'contain',
  },
  passwordRequirement: {
    fontSize: 18,
    color: '#F5F5F5',
    marginBottom: 5,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContainer: {
    backgroundColor: '#333',
    padding: 40,
    borderRadius: 10,
    width: '80%',
    alignItems: 'flex-start',
    position: 'relative',
  },
  closeIconContainer: { 
    position: 'absolute',
    top: 15,
    right: 15,
    padding: 5,
  },
  closeIconImage: {
    width: 24,
    height: 24,
    resizeMode: 'contain',
    tintColor: '#F5F5F5',
  },
  centeredText: {
    alignSelf: 'center',
    textAlign: 'center',
  },
  closeButton: {
    marginTop: 20,
    paddingVertical: 10,
    paddingHorizontal: 50,
    backgroundColor: '#fff',
    borderRadius: 10,
    alignSelf: 'center',
  },
  closeButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: 'bold',
  },
  radioContainer: {
    marginTop: 8,
    marginBottom: 20,
    flexDirection: 'column',
    alignSelf: 'center',
  },
  radioOption: {
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioImage: {
    width: 24,
    height: 24,
    marginRight: 8,
  },
  radioText: {
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 50, // de 50 para 20 (desce 30px)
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
    marginBottom: 10,
  },
  buttonText: {
    color: '#000',
    fontSize: 18,
    fontWeight: 'bold',
  },
  birthDateErrorIcon: {
    position: 'absolute',
    right: 45, // mesmo espaçamento do erro da senha
    top: '50%',
    transform: [{ translateY: -12 }],
    width: 24,
    height: 24,
    resizeMode: 'contain',
    tintColor: 'rgb(255, 65, 65)',
  },
  birthDateInfoIcon: {
    position: 'absolute',
    right: 10, // igual infoIcon
    top: '50%',
    transform: [{ translateY: -10 }],
  },
});