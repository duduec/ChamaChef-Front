import AntDesign from '@expo/vector-icons/AntDesign';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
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
  const [establishmentNameFocused, setEstablishmentNameFocused] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [isClosingModal, setIsClosingModal] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);

  const router = useRouter();
  const { name, email, phone, birthDate, password, userType, city } = useLocalSearchParams();

  const handleAdvance = async () => {
    let hasError = false;
    if (!establishmentName) { setIsNameInvalid(true); hasError = true; } else { setIsNameInvalid(false); }
    if (!role) { setIsRoleInvalid(true); hasError = true; } else { setIsRoleInvalid(false); }
    if (!interest) { setIsInterestInvalid(true); hasError = true; } else { setIsInterestInvalid(false); }
    if (hasError) return;
    
    // Mostrar modal imediatamente
    setIsRegistering(true);
    setShowSuccessModal(true);
    
    try {
      await registerUser({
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
      // API deu sucesso - atualizar estado do modal
      setIsRegistering(false);
    } catch (err) {
      console.error(err);
      // Se deu erro, fechar modal e mostrar alerta
      setShowSuccessModal(false);
      setIsRegistering(false);
      Alert.alert('Erro', 'Não foi possível criar a conta.');
    }
  };

  // Função para lidar com o sucesso do cadastro
  const handleSuccessModalClose = () => {
    if (isClosingModal) return; // Previne múltiplos cliques
    
    setIsClosingModal(true);
    
    // Fechar modal primeiro
    setShowSuccessModal(false);
    setIsRegistering(false);
    
    // Usar setTimeout para garantir que o modal feche antes da navegação
    setTimeout(() => {
      setIsClosingModal(false); // Reset do estado
      router.replace('/home');
    }, 100);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <TouchableOpacity style={styles.backButton} onPress={() => router.replace('/register/register_segunda_etapa')}>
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
              establishmentNameFocused && !isNameInvalid && styles.focusedBorder
            ]}
            placeholder="Digite o nome do seu estabelecimento"
            placeholderTextColor="#999"
            value={establishmentName}
            onChangeText={t => { setEstablishmentName(t); setIsNameInvalid(false); }}
            onFocus={() => setEstablishmentNameFocused(true)}
            onBlur={() => setEstablishmentNameFocused(false)}
          />
          <Text style={styles.inputLabel}>Qual profissional você procura?</Text>
          <TouchableOpacity
            style={[styles.pickerWrapper, isRoleInvalid && styles.errorBorder]}
            onPress={() => setRoleOpen(true)}
            activeOpacity={0.8}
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
            onSelect={v => { setRole(v); setIsRoleInvalid(false); }}
            title="Qual profissional você procura?"
          />
          <Text style={styles.inputLabel}>Qual emprego você oferece?</Text>
          <TouchableOpacity
            style={[styles.pickerWrapper, isInterestInvalid && styles.errorBorder]}
            onPress={() => setInterestOpen(true)}
            activeOpacity={0.8}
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
            onSelect={v => { setInterest(v); setIsInterestInvalid(false); }}
            title="Qual emprego você oferece?"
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
          onClose={isRegistering ? () => {} : handleSuccessModalClose}
          title={isRegistering ? "Criando conta..." : "Sucesso!"}
          message={isRegistering ? "Aguarde enquanto criamos sua conta..." : "Sua conta de estabelecimento foi criada com sucesso! Bem-vindo ao ChamaChef!"}
          buttonText={isRegistering ? "Carregando..." : "Entrar no App"}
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
    top: 40,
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
    marginTop: -30,
    marginBottom: 40,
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
    bottom: 50,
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
});
