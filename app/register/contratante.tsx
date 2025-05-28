import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import RNPickerSelect from 'react-native-picker-select';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { registerUser } from '../../services/auth';

export default function CozinheiroRoleScreen() {
  const [role, setRole] = useState('');
  const [interest, setInterest] = useState('');
  const [isFromRS, setIsFromRS] = useState(false);
  const [isFirstJob, setIsFirstJob] = useState(false);

  const router = useRouter();
  const {
    name,
    email,
    phone,
    birthDate,
    password,
    userType
  } = useLocalSearchParams();

  const handleAdvance = async () => {
    if (!role || !interest) {
      Alert.alert('Erro', 'Preencha todos os campos');
      return;
    }

    try {
      await registerUser({
        name: String(name),
        email: String(email),
        phone: String(phone),
        birthDate: String(birthDate),
        password: String(password),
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
    <View style={styles.container}>
      <Text style={styles.title}>Criar Conta</Text>

      <RNPickerSelect
        onValueChange={(value) => setRole(value)}
        value={role}
        placeholder={{ label: 'Qual profissional você procura?', value: null }}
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
        onValueChange={(value) => setInterest(value)}
        value={interest}
        placeholder={{ label: 'Qual emprego você oferece?', value: null }}
        items={[
          { label: 'Freelance', value: 'freela' },
          { label: 'Emprego fixo', value: 'fixo' },
          { label: 'Ambos', value: 'ambos' },
        ]}
        style={pickerSelectStyles}
      />

      <TouchableOpacity style={styles.radioOption} onPress={() => setIsFromRS(!isFromRS)}>
        <Text style={styles.radioText}>{isFromRS ? '🔘' : '⚪'} Sou de Pelotas</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.radioOption} onPress={() => setIsFirstJob(!isFirstJob)}>
        <Text style={styles.radioText}>{isFirstJob ? '🔘' : '⚪'} É meu primeiro emprego</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.button} onPress={handleAdvance}>
        <Text style={styles.buttonText}>Criar Conta</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1E1E',
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    alignSelf: 'center',
    marginBottom: 32,
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 8,
  },
  radioText: {
    color: '#fff',
    fontSize: 16,
  },
  button: {
    backgroundColor: '#ed6c43',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 24,
  },
  buttonText: {
    color: '#fffefb',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

const pickerSelectStyles = StyleSheet.create({
  inputIOS: {
    backgroundColor: '#F2EFE9',
    padding: 12,
    borderRadius: 10,
    marginBottom: 20,
    fontSize: 16,
    color: '#2E2E2E',
  },
  inputAndroid: {
    backgroundColor: '#F2EFE9',
    padding: 12,
    borderRadius: 10,
    marginBottom: 20,
    fontSize: 16,
    color: '#2E2E2E',
  },
});
