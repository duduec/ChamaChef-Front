import React, { useState } from 'react';
import {
  Alert,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import RNPickerSelect from 'react-native-picker-select';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { registerUser } from '../../services/auth';

export default function ContratanteRoleScreen() {
  const [establishmentName, setEstablishmentName] = useState('');
  const [role, setRole] = useState('');
  const [interest, setInterest] = useState('');
  const [isFromRS, setIsFromRS] = useState(false);
  const [isFirstJob, setIsFirstJob] = useState(false);

  const router = useRouter();
  const { name, email, phone, birthDate, password, userType, city } = useLocalSearchParams();

  const handleAdvance = async () => {
    if (!establishmentName || !role || !interest) {
      Alert.alert('Erro', 'Preencha todos os campos');
      return;
    }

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
            isFromRS,
            isFirstJob
          });

      Alert.alert('Sucesso', 'Conta criada com sucesso!');
      router.replace('/home');
    } catch (err) {
      console.error(err);
      Alert.alert('Erro', 'Não foi possível criar a conta.');
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <Text style={styles.title}>Criar Conta</Text>

      <TextInput
        style={styles.input}
        placeholder="Nome do estabelecimento:"
        placeholderTextColor="#999"
        value={establishmentName}
        onChangeText={setEstablishmentName}
      />

      <RNPickerSelect
        onValueChange={setRole}
        value={role}
        placeholder={{ label: 'O que o seu estabelecimento procura?', value: '' }}
        items={[
          { label: 'Cozinheiro', value: 'cook' },
          { label: 'Auxiliar', value: 'assistant' },
          { label: 'Chef', value: 'chef' },
          { label: 'Garçom', value: 'garcom' },
          { label: 'Confeiteiro', value: 'confeiteiro' },
          { label: 'Outros', value: 'outros' },
        ]}
        style={pickerSelectStyles}
      />

      <RNPickerSelect
        onValueChange={setInterest}
        value={interest}
        placeholder={{ label: 'Qual cargo o seu estabelecimento oferece?', value: '' }}
        items={[
          { label: 'Freelance', value: 'freela' },
          { label: 'Emprego fixo', value: 'fixo' },
          { label: 'Ambos', value: 'ambos' },
        ]}
        style={pickerSelectStyles}
      />

      <TouchableOpacity style={styles.button} onPress={handleAdvance}>
        <Text style={styles.buttonText}>Criar Conta</Text>
      </TouchableOpacity>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1E1E',
    paddingHorizontal: 24,
    justifyContent: 'flex-start',
    paddingTop: 60,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    alignSelf: 'center',
    marginBottom: 60,
  },
  input: {
    backgroundColor: '#2A2A2A',
    color: '#fff',
    padding: 14,
    borderRadius: 10,
    marginBottom: 20,
    fontSize: 16,
  },
  button: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 18,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 80,
  },
  buttonText: {
    color: '#000',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

const pickerSelectStyles = StyleSheet.create({
  inputIOS: {
    backgroundColor: '#2A2A2A',
    padding: 14,
    borderRadius: 10,
    marginBottom: 20,
    color: '#fff',
    fontSize: 16,
  },
  inputAndroid: {
    backgroundColor: '#2A2A2A',
    padding: 14,
    borderRadius: 10,
    marginBottom: 20,
    color: '#fff',
    fontSize: 16,
  },
});
