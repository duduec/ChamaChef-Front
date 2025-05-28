import React, { useState } from 'react';
import { registerUser } from '../../services/auth';
import {
  Alert,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from 'react-native';
import RNPickerSelect from 'react-native-picker-select';
import { useRouter, Link } from 'expo-router';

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
  const [userType, setUserType] = useState<'chef' | 'recruiter' | null>(null);
  const router = useRouter();

  const handleRegister = async () => {
    if (password !== confirmPassword) {
      Alert.alert('Erro', 'As senhas não coincidem!');
      return;
    }

    if (!userType) {
      Alert.alert('Erro', 'Selecione o tipo de usuário!');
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

      if (userType === 'chef') {
        router.replace('/register/cozinheiro');
      } else {
        router.replace('/register/contratante');
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Erro', 'Não foi possível criar a conta.');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Criar Conta</Text>

      <TextInput style={styles.input} placeholder="nome completo:" value={name} onChangeText={setName} placeholderTextColor="#999" />
      <TextInput style={styles.input} placeholder="email:" keyboardType="email-address" value={email} onChangeText={setEmail} placeholderTextColor="#999" />
      <TextInput style={styles.input} placeholder="número de telefone:" keyboardType="phone-pad" value={phone} onChangeText={setPhone} placeholderTextColor="#999" />
      <TextInput style={styles.input} placeholder="data de nascimento:" value={birthDate} onChangeText={setBirthDate} placeholderTextColor="#999" />
      <TextInput style={styles.input} placeholder="senha:" secureTextEntry value={password} onChangeText={setPassword} placeholderTextColor="#999" />
      <TextInput style={styles.input} placeholder="confirmar senha:" secureTextEntry value={confirmPassword} onChangeText={setConfirmPassword} placeholderTextColor="#999" />

      <View style={styles.radioContainer}>
        <TouchableOpacity style={styles.radioOption} onPress={() => setUserType('chef')}>
          <Text style={styles.radioText}>{userType === 'chef' ? '🔘' : '⚪'} Sou Chef</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.radioOption} onPress={() => setUserType('recruiter')}>
          <Text style={styles.radioText}>{userType === 'recruiter' ? '🔘' : '⚪'} Estou em busca de um Chef</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.button} 
      onPress={handleRegister}>
        <Link href="/home">
        <Text style={styles.buttonText}>Avançar</Text>
        </Link> 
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
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 24,
  },
  input: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    fontSize: 16,
    color: '#000',
  },
  radioContainer: {
    marginVertical: 24,
    alignItems: 'center',
  },
  radioOption: {
    marginBottom: 12,
  },
  radioText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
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
    fontSize: 18,
  },
});
