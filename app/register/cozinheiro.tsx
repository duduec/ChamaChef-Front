import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import RNPickerSelect from 'react-native-picker-select';
import { registerUser } from '../../services/auth';

export default function ContratanteRoleScreen() {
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
    userType,
    city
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
      behavior={Platform.OS === "ios" ? "padding" : "height"} 
      style={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={() => router.replace('/register/register_segunda_etapa')}>
        <Text style={styles.backIcon}>{'<'}</Text>
      </TouchableOpacity>
      <View style={styles.innerContainer}>
        <Text style={styles.title}>Criar ContaSS</Text>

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
      </View>

      <View style={styles.bottomContainer}>
        <TouchableOpacity style={styles.button} onPress={handleAdvance}>
          <Text style={styles.buttonText}>Criar Conta</Text>
        </TouchableOpacity>
      </View>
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
  backIcon: {
    fontSize: 32,
    color: '#fff',
    fontWeight: 'bold',
  },
  innerContainer: {
    flex: 1,
    justifyContent: 'flex-start',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    alignSelf: 'center',
    marginBottom: 150,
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
    width: 300,
    height: 60,
    backgroundColor: '#E76F51',
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 210,
    marginBottom: 20,
    justifyContent: 'center',
  },
  buttonText: {
    color: '#fffefb',
    fontSize: 18,
    fontWeight: 'bold',
  },
  bottomContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 10,
  }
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
