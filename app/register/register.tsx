import React, { useState } from 'react';
import {
  Alert,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';

export default function RegisterStartScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [userType, setUserType] = useState<'chef' | 'recruiter' | undefined>(undefined);
  const router = useRouter();

  const handleAdvance = () => {
    if (password !== confirmPassword) {
      Alert.alert('Erro', 'As senhas não coincidem!');
      return;
    }

    if (!userType) {
      Alert.alert('Erro', 'Selecione o tipo de usuário!');
      return;
    }

    const data = {
      name,
      email,
      phone,
      birthDate,
      password,
      userType,
    };

    if (userType === 'chef') {
      router.push({ pathname: '/register/cozinheiro', params: data });
    } else {
      router.push({ pathname: '/register/contratante', params: data });
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Criar Conta</Text>

      <ScrollView
        contentContainerStyle={styles.formContainer}
        showsVerticalScrollIndicator={false}
      >
        <TextInput
          style={styles.input}
          placeholder="nome completo:"
          value={name}
          onChangeText={setName}
          placeholderTextColor="#999"
        />
        <TextInput
          style={styles.input}
          placeholder="email:"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
          placeholderTextColor="#999"
        />
        <TextInput
          style={styles.input}
          placeholder="número de telefone:"
          keyboardType="phone-pad"
          value={phone}
          onChangeText={setPhone}
          placeholderTextColor="#999"
        />
        <TextInput
          style={styles.input}
          placeholder="data de nascimento:"
          value={birthDate}
          onChangeText={setBirthDate}
          placeholderTextColor="#999"
        />
        <TextInput
          style={styles.input}
          placeholder="qual a sua cidade:"
          value={birthDate}
          onChangeText={setBirthDate}
          placeholderTextColor="#999"
        />
        <TextInput
          style={styles.input}
          placeholder="senha:"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          placeholderTextColor="#999"
        />
        <TextInput
          style={styles.input}
          placeholder="confirmar senha:"
          secureTextEntry
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          placeholderTextColor="#999"
        />

        <View style={styles.radioContainer}>
          <TouchableOpacity
            style={styles.radioOption}
            onPress={() => setUserType('chef')}
          >
            <Text style={styles.radioText}>
              {userType === 'chef' ? '🔘' : '⚪'} Sou Chef
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.radioOption}
            onPress={() => setUserType('recruiter')}
          >
            <Text style={styles.radioText}>
              {userType === 'recruiter' ? '🔘' : '⚪'} Estou em busca de um Chef
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.radioOption}
            onPress={() => setUserType('recruiter')}
          >
            <Text style={styles.radioText}>
              {userType === 'recruiter' ? '🔘' : '⚪'} Sou um Estabelecimento
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.button} onPress={handleAdvance}>
          <Text style={styles.buttonText}>Avançar</Text>
        </TouchableOpacity>
      </ScrollView>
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
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 50, 
    marginTop: 20, 
  },
  formContainer: {
    paddingBottom: 60,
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
    marginTop: 16,
    marginBottom: 32,
    alignItems: 'flex-start',
  },
  radioOption: {
    marginBottom: 12,
  },
  radioText: {
    color: '#fff',
    fontSize: 16,
  },
  button: {
    width: 300, 
    height: 60,
    marginBottom: 20,
    marginTop: 90,
    backgroundColor: '#E76F51',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center', 
  },
  buttonText: {
    color: '#fffefb',
    fontWeight: 'bold',
    fontSize: 18,
  },
});