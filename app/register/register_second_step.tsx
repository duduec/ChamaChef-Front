import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import Octicons from '@expo/vector-icons/Octicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Easing,
  Keyboard,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { TextInputMask } from 'react-native-masked-text';
import CustomSelect from '../../components/CustomSelect';
import SuccessModal from '../../components/SuccessModal';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../services/api';
import { registerUser } from '../../services/auth';

export default function RegisterSecondStepScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const params = useLocalSearchParams();
  const { setGuest, signIn } = useAuth();

  // Estados dos campos
  const [city, setCity] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [establishmentName, setEstablishmentName] = useState('');
  const [establishmentNameFocused, setEstablishmentNameFocused] = useState(false);
  const scrollRef = useRef<ScrollView | null>(null);
  const establishmentInputRef = useRef<View | null>(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  
  // Estados para o modal de sucesso e registro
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

  // Estados de modais (apenas seletor)
  const [roleSelectOpen, setRoleSelectOpen] = useState(false);
  // Mostra o campo enquanto o tipo selecionado for 'estabelecimento',
  // independentemente do modal estar aberto ou não
  const [hasShownEstablishmentInput, setHasShownEstablishmentInput] = useState(false);
  const establishmentAppear = React.useRef(new Animated.Value(0)).current;
  // Renderiza se for estabelecimento e (já mostrou uma vez) ou (o modal está fechado)
  const shouldRenderEstablishmentInput = selectedRole === 'estabelecimento' && (hasShownEstablishmentInput || !roleSelectOpen);

  useEffect(() => {
    // Quando seleciona Estabelecimento e o modal fecha pela primeira vez, anima a entrada
    if (selectedRole === 'estabelecimento' && !roleSelectOpen) {
      if (!hasShownEstablishmentInput) {
        establishmentAppear.setValue(0);
        Animated.timing(establishmentAppear, {
          toValue: 1,
          duration: 250,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }).start(() => setHasShownEstablishmentInput(true));
      } else {
        // Garante que permanece visível sem reanimar
        establishmentAppear.setValue(1);
      }
    }
    // Se trocar o tipo de perfil, reseta o estado
    if (selectedRole !== 'estabelecimento') {
      setHasShownEstablishmentInput(false);
      establishmentAppear.setValue(0);
    }
  }, [selectedRole, roleSelectOpen, hasShownEstablishmentInput, establishmentAppear]);

  // Scroll automático quando o teclado aparecer e o input de estabelecimento estiver focado
  useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener('keyboardDidShow', () => {
      setKeyboardVisible(true);
      if (establishmentNameFocused && establishmentInputRef.current) {
        establishmentInputRef.current.measureLayout(
          scrollRef.current as any,
          (x, y) => {
            scrollRef.current?.scrollTo({ y: y - 100, animated: true });
          },
          () => {}
        );
      }
    });
    const keyboardDidHideListener = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardVisible(false);
    });

    return () => {
      keyboardDidShowListener.remove();
      keyboardDidHideListener.remove();
    };
  }, [establishmentNameFocused]);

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
    const age = now.getFullYear() - year - ( (now.getMonth() + 1 < month) || ( (now.getMonth() + 1 === month) && (now.getDate() < day) ) ? 1 : 0);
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

  // Validação em tempo real da data
  const validateBirthDateInRealTime = (dateStr: string) => {
    if (!dateStr) return false;
    if (dateStr.length >= 2) {
      const dayPart = dateStr.substring(0, 2);
      const day = parseInt(dayPart);
      if (isNaN(day) || day < 1 || day > 31) return true;
    }
    if (dateStr.length >= 5) {
      const monthPart = dateStr.substring(3, 5);
      const month = parseInt(monthPart);
      if (isNaN(month) || month < 1 || month > 12) return true;
    }
    if (dateStr.length === 10) {
      return isValidBirthDate(dateStr) !== null;
    }
    return false;
  };

  // Validação em tempo real do telefone
  const validatePhoneInRealTime = (phone: string) => {
    if (!phone) return false;
    if (phone.length >= 4) {
      const dddPart = phone.substring(1, 3);
      const ddd = parseInt(dddPart);
      if (isNaN(ddd) || ddd < 11 || ddd > 99) return true;
    }
    if (phone.length >= 14) {
      return isValidPhone(phone) !== null;
    }
    return false;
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



  const handleBack = async () => {
    await saveSecondStepData();
    router.replace('/register/register');
  };

  // Função para registro direto (contratante e estabelecimento)
  const handleDirectRegister = async () => {
    const normalizedRole = String(selectedRole || '').trim().toLowerCase();
    const trimmedEstablishment = establishmentName.trim();

    if (normalizedRole === 'estabelecimento' && !trimmedEstablishment) {
      setRegisterErrorText('Informe o nome do estabelecimento.');
      setRegisterOutcome('error');
      registerOutcomeRef.current = 'error';
      setShowSuccessModal(true);
      setShowChefLoader(false);
      setChefExit(true);
      return;
    }

    // Mostrar loader Chef imediatamente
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

    const { name, email, password } = params;
    
    try {
      const response = await registerUser({
        name: String(name),
        email: String(email),
        phone: String(phone),
        birthDate: String(birthDate),
        city: String(city),
        password: String(password),
        userType: normalizedRole,
        establishmentName: normalizedRole === 'estabelecimento' ? trimmedEstablishment : undefined,
      });

      // Espera que o backend retorne user + token. Se não retornar token, faz login de fallback.
      if (response?.user?.id) {
        await AsyncStorage.setItem('userId', String(response.user.id));
        await AsyncStorage.setItem('userType', normalizedRole);
      }

      if (response?.token && response?.user) {
        // Login imediato pós cadastro
        await signIn(
          {
            ...response.user,
            userType: normalizedRole,
            establishmentName:
              normalizedRole === 'estabelecimento'
                ? (response.user as any)?.establishmentName ?? trimmedEstablishment ?? null
                : (response.user as any)?.establishmentName ?? null,
          },
          response.token
        );
        setGuest(false);
      } else {
        // Fallback: tenta login manual se backend não deu token direto
        try {
          const loginRes = await api.post('/login', { email: String(email), password: String(password) });
          if (loginRes?.data?.user && loginRes?.data?.token) {
            const patchedUser = {
              ...loginRes.data.user,
              userType: loginRes.data.user.userType || normalizedRole,
              establishmentName:
                loginRes.data.user.establishmentName ??
                (normalizedRole === 'estabelecimento' ? trimmedEstablishment : null),
            };
            await signIn(patchedUser, loginRes.data.token);
            // Garante persistência de userType caso login não traga
            if (!loginRes.data.user.userType || normalizedRole) {
              await AsyncStorage.setItem('user', JSON.stringify(patchedUser));
            }
            setGuest(false);
          }
        } catch (e) {
          // Silencia erro de fallback, usuário continuará não autenticado
        }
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
  };

  // Função para lidar com o sucesso do cadastro
  const handleSuccessModalClose = async () => {
    if (isClosingModal) return;
    
    setIsClosingModal(true);
    
    try {
      await AsyncStorage.multiRemove(['registerFirstStep', 'registerSecondStep']);
    } catch (e) {
      // Erro silencioso
    }
    
    setShowSuccessModal(false);
    setIsRegistering(false);
    
    setTimeout(() => {
      setIsClosingModal(false);
  router.replace('/(tabs)/home');
    }, 100);
  };

  // Persistência dos dados
  useEffect(() => {
    const loadSecondStepData = async () => {
      try {
        const saved = await AsyncStorage.getItem('registerSecondStep');
        if (saved) {
          const { city, birthDate, phone, selectedRole, establishmentName } = JSON.parse(saved);
          setCity(city || '');
          setBirthDate(birthDate || '');
          setPhone(phone || '');
          setSelectedRole(selectedRole || null);
          setEstablishmentName(establishmentName || '');
          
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
      // Requisito: sempre zerar o tipo de perfil ao sair desta página
      // Portanto, persistimos os demais campos e mantemos selectedRole como null
  await AsyncStorage.setItem('registerSecondStep', JSON.stringify({ city, birthDate, phone, establishmentName, selectedRole: null }));
    } catch (e) {}
  };

  // Sempre que esta tela perder o foco (saída/navegação), zerar o tipo de perfil
  useEffect(() => {
    const unsubscribe = (navigation as any).addListener?.('blur', () => {
      // Limpa estados locais
      setSelectedRole(null);
      setIsRoleValid(false);
      setIsRoleInvalid(false);
      // Atualiza persistência para refletir limpeza
      AsyncStorage.getItem('registerSecondStep')
        .then(saved => {
          if (saved) {
            try {
              const data = JSON.parse(saved);
              const updated = { ...data, selectedRole: null };
              AsyncStorage.setItem('registerSecondStep', JSON.stringify(updated)).catch(() => {});
            } catch {}
          } else {
            AsyncStorage.setItem('registerSecondStep', JSON.stringify({ city, birthDate, phone, establishmentName, selectedRole: null })).catch(() => {});
          }
        })
        .catch(() => {});
    });
    return unsubscribe;
  }, [navigation, city, birthDate, phone, establishmentName]);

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
    
    // Faz o registro direto para todos os tipos de perfil
    handleDirectRegister();
  };

  return (
    <View style={styles.container}>
      {/* Botão de voltar */}
      <TouchableOpacity style={styles.backButton} onPress={handleBack}>
        <Octicons name="chevron-left" size={30} color="#fff" />
      </TouchableOpacity>

      <View style={styles.titleContainer}>
        <Text style={styles.title}>Crie a sua conta</Text>
      </View>

      {/* Fundo do título para evitar conteúdo passando por baixo */}
      <View style={styles.titleBackground} />

      {/* Header fixo abaixo do título */}
      <View style={styles.headerContainer} />

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.formContainer}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        style={styles.scroll}
      >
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
              placeholder="data de nascimento: DD/MM/AAAA"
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
            {/* Ícone info removido conforme solicitado */}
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
              placeholder="telefone: (XX) XXXXX-XXXX"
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
            {/* Ícone info removido conforme solicitado */}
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
                setCity(text);
                
                const isValid = validateCity(text);
                setIsCityValid(isValid);
                
                if (isCityInvalid && isValid) setIsCityInvalid(false);
              }}
              onFocus={() => setCityFocused(true)}
              onBlur={() => setCityFocused(false)}
              placeholderTextColor="rgba(245, 245, 245, 0.5)"
              autoCorrect={false}
              autoCapitalize="none"
            />
          </View>
        </View>

        {/* Seleção de perfil */}
        <View style={[styles.inputWrapper, { marginTop: 10, marginBottom: 8 }]}> 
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
                    chef: 'Chef',
                    contratante: 'Contratante',
                    estabelecimento: 'Estabelecimento',
                  }[selectedRole] : 'Selecione...'}
              </Text>
              <View style={styles.inputIconsContainer}>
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
              { label: 'Chef', value: 'chef', description: 'Para cozinheiros, garçons, confeiteiros e profissionais da culinária' },
              { label: 'Contratante', value: 'contratante', description: 'Para pessoas que querem encontrar seu chef para festas, eventos e ocasiões especiais' },
              { label: 'Estabelecimento', value: 'estabelecimento', description: 'Para restaurantes, lanchonetes, padarias e outros negócios gastronômicos' },
            ]}
            value={selectedRole || ''}
            onSelect={handleRoleSelect}
            title="Escolha um tipo de perfil"
            showSeparators={true}
            fitContent={true}
            autoCloseOnSelectDelayMs={500}
          />
        </View>

        {/* Nome do estabelecimento (condicional) - aparece após o modal fechar com animação */}
        {shouldRenderEstablishmentInput && (
          <Animated.View
            style={{
              opacity: establishmentAppear,
              transform: [
                {
                  translateY: establishmentAppear.interpolate({
                    inputRange: [0, 1],
                    outputRange: [8, 0],
                  }),
                },
              ],
            }}
          >
            <View style={styles.inputWrapper} ref={establishmentInputRef}>
              <View style={styles.inputInfoContainer}>
                <TextInput
                  style={[
                    styles.input,
                    establishmentNameFocused && styles.focusedBorder,
                  ]}
                  placeholder="nome do estabelecimento:"
                  value={establishmentName}
                  onChangeText={text => setEstablishmentName(text)}
                  onFocus={() => {
                    setEstablishmentNameFocused(true);
                    setTimeout(() => {
                      if (establishmentInputRef.current) {
                        establishmentInputRef.current.measureLayout(
                          scrollRef.current as any,
                          (x, y) => {
                            scrollRef.current?.scrollTo({ y: Math.max(0, y - 220), animated: true });
                          },
                          () => {
                            // Fallback: rola para o fim se measureLayout falhar
                            scrollRef.current?.scrollToEnd({ animated: true });
                          }
                        );
                      }
                    }, 100);
                  }}
                  onBlur={() => setEstablishmentNameFocused(false)}
                  placeholderTextColor="rgba(245, 245, 245, 0.5)"
                  autoCorrect={false}
                />
              </View>
            </View>
          </Animated.View>
        )}
        </ScrollView>
        {/* Espaço extra para permitir mais scroll manual acima do teclado (só quando teclado visível) */}
        {keyboardVisible ? <View style={{ height: 240 }} /> : null}

      {/* Botão criar conta */}
      <View style={styles.bottomContainer}>
        <TouchableOpacity style={styles.button} onPress={validateFields}>
          <Text style={styles.buttonText}>Criar Conta</Text>
        </TouchableOpacity>
      </View>

      {/* Modal de sucesso/loading */}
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

      {/* Modais de info de nascimento e telefone removidos conforme solicitado */}

      {/* Modal de Tipos de Perfil removido conforme solicitado */}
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
  scroll: {
    marginTop: -65,
    paddingTop: 65,
  },
  backButton: {
    position: 'absolute',
    top: 80,
    left: 20,
    zIndex: 15,
  },
  titleContainer: {
    position: 'absolute',
    top: 77,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#F5F5F5',
    textAlign: 'center',
    lineHeight: 36,
  },
  titleBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 134,
    backgroundColor: '#1E1E1E',
    zIndex: 5,
  },
  headerContainer: {
    position: 'absolute',
    top: 133, // margem após o título
    left: 24,
    right: 24,
    height: 1,
    backgroundColor: 'rgba(245,245,245,0)',
    zIndex: 10,
  },
  headerText: {
    color: 'rgba(245,245,245,0.8)',
    fontSize: 14,
    fontWeight: '500',
  },
  formContainer: {
    // Deixe o conteúdo rolar por baixo do header
    paddingTop: 100,
    paddingBottom: 300,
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
    paddingVertical: 16,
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
    borderColor: '#22c55e', 
    borderWidth: 1,
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 92,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  button: {
    width: 280,
    height: 60,
    backgroundColor: '#fff',
    borderRadius: 30,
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
    marginBottom: 8,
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
    paddingVertical: 16,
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
});
