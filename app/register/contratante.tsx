import React, { useState } from 'react';
import { registerUser } from '../../services/auth';
import { Alert, View, Text, TextInput, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import RNPickerSelect from 'react-native-picker-select';
import { useRouter } from 'expo-router';

export default function ContratanteRegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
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
        role: 'employer',
        interest: 'hire',
        isFirstJob: false,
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
      <Text style={styles.title}>Cadastro do Contratante</Text>

      <TextInput style={styles.input} placeholder="nome completo" value={name} onChangeText={setName} placeholderTextColor="#999" />
      <TextInput style={styles.input} placeholder="email" keyboardType="email-address" value={email} onChangeText={setEmail} placeholderTextColor="#999" />
      <TextInput style={styles.input} placeholder="telefone" keyboardType="phone-pad" value={phone} onChangeText={setPhone} placeholderTextColor="#999" />
      <TextInput style={styles.input} placeholder="data de nascimento" value={birthDate} onChangeText={setBirthDate} placeholderTextColor="#999" />
      <TextInput style={styles.input} placeholder="nome do estabelecimento" value={companyName} onChangeText={setCompanyName} placeholderTextColor="#999" />
      <TextInput style={styles.input} placeholder="senha" secureTextEntry value={password} onChangeText={setPassword} placeholderTextColor="#999" />
      <TextInput style={styles.input} placeholder="confirmar senha" secureTextEntry value={confirmPassword} onChangeText={setConfirmPassword} placeholderTextColor="#999" />

      <TouchableOpacity style={styles.radioOption} onPress={() => setIsFromRS(!isFromRS)}>
        <Text>{isFromRS ? '🔘' : '⚪'} Sou do Rio Grande do Sul</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.button} onPress={handleRegister}>
        <Text style={styles.buttonText}>Criar Conta</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9F9F6',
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
  radioOption: {
    alignItems: 'center',
    marginBottom: 16,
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
