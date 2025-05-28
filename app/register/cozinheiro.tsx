import React, { useState } from 'react';
import { registerUser } from '../../services/auth';
import { Alert, View, Text, TextInput, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import RNPickerSelect from 'react-native-picker-select';
import { useRouter } from 'expo-router';



export default function CozinheiroRegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('');
  const [interest, setInterest] = useState('');
  const [isFirstJob, setIsFirstJob] = useState(false);
  const [isFromRS, setIsFromRS] = useState(false);
  const router = useRouter();


  const handleRegister = async () => {
    if (password !== confirmPassword) {
      Alert.alert('Erro', 'As senhas não coincidem!');
      return;
    }

    try {
      await registerUser({
        name,
        email,
        phone,
        birthDate,
        password,
        role,
        interest,
        isFirstJob,
        isFromRS,
      });

      Alert.alert('Sucesso', 'Conta criada com sucesso!');
      router.replace('/home');
      
    } catch (error) {
      console.error(error);
      Alert.alert('Erro', 'Não foi possível criar a conta.');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Crie a sua Conta</Text>

      <TextInput style={styles.input} placeholder="nome completo" value={name} onChangeText={setName} placeholderTextColor="#999" />
      <TextInput style={styles.input} placeholder="email" keyboardType="email-address" value={email} onChangeText={setEmail} placeholderTextColor="#999" />
      <TextInput style={styles.input} placeholder="número de telefone" keyboardType="phone-pad" value={phone} onChangeText={setPhone} placeholderTextColor="#999" />
      <TextInput style={styles.input} placeholder="data de nascimento" value={birthDate} onChangeText={setBirthDate} placeholderTextColor="#999" />
      <TextInput style={styles.input} placeholder="senha" secureTextEntry value={password} onChangeText={setPassword} placeholderTextColor="#999" />
      <TextInput style={styles.input} placeholder="confirmar senha" secureTextEntry value={confirmPassword} onChangeText={setConfirmPassword} placeholderTextColor="#999" />

      <RNPickerSelect
        onValueChange={(value) => setRole(value)}
        value={role}
        placeholder={{ label: 'Qual é o seu cargo?', value: null }}
        items={[
          { label: 'Chef de Cozinha', value: 'chef' },
          { label: 'Cozinheiro(a)', value: 'cook' },
          { label: 'Auxiliar de Cozinha', value: 'assistant' },
          { label: 'Chapeiro(a)', value: 'grill' },
          { label: 'Outro', value: 'other' },
        ]}
        style={pickerSelectStyles}
      />

      <RNPickerSelect
        onValueChange={(value) => setInterest(value)}
        value={interest}
        placeholder={{ label: 'O que você busca?', value: null }}
        items={[
          { label: 'Emprego fixo', value: 'job' },
          { label: 'Freelancer', value: 'freela' },
          { label: 'Ambos', value: 'both' },
        ]}
        style={pickerSelectStyles}
      />

      <View style={styles.radioContainer}>
        <TouchableOpacity style={styles.radioOption} onPress={() => setIsFirstJob(!isFirstJob)}>
          <Text>{isFirstJob ? '🔘' : '⚪'} É o meu primeiro emprego</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.radioOption} onPress={() => setIsFromRS(!isFromRS)}>
          <Text>{isFromRS ? '🔘' : '⚪'} Sou do Rio Grande do Sul</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.button} onPress={handleRegister}>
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
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 20,
    alignSelf: 'center',
  },
  input: {
    backgroundColor: '#F2EFE9',
    padding: 12,
    borderRadius: 10,
    marginBottom: 20,
    color: '#2E2E2E',
    borderWidth: 1.5,
    borderColor: '#E5E5E5',
  },
  radioContainer: {
    marginVertical: 16,
    alignItems: 'center',
  },
  radioOption: {
    marginBottom: 5,
  },
  button: {
    backgroundColor: '#ed6c43',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: {
    color: '#fffefb',
    fontWeight: 'bold',
    fontSize: 16,
  },
});

const pickerSelectStyles = StyleSheet.create({
  inputIOS: {
    backgroundColor: '#ed6c43',
    padding: 12,
    borderRadius: 10,
    marginBottom: 10,
    color: '#000',
  },
  inputAndroid: {
    backgroundColor: '#ed6c43',
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
    color: '#000',
  },
});
