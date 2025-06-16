import React, { useState } from 'react';
import {
  Alert,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';

export default function RegisterStartScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [city, setCity] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [userType, setUserType] = useState<'chef' | 'recruiter' | 'establishment' | null>(null);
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
      city,
      password,
      userType,
    };

    if (userType === 'chef') {
      router.push({ pathname: '/register/cozinheiro', params: data });
    } else {
      router.push({ pathname: '/register/contratante', params: data });
    }
  };

  const handleRadioPress = (type: 'chef' | 'recruiter' | 'establishment') => {
    if (userType === type) {
      setUserType(null); // Se já estiver selecionado, desmarca
    } else {
      setUserType(type); // Marca o novo tipo
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={() => router.replace('/login')}>
        <Image
          source={require('../../assets/icons/Voltar.png')}
          style={styles.backImage}
        />
      </TouchableOpacity>

      <Text style={styles.title}>Crie a sua conta</Text>

      <ScrollView
        contentContainerStyle={styles.formContainer}
        showsVerticalScrollIndicator={false}
      >
        <TextInput
          style={styles.input}
          placeholder="nome completo:"
          value={name}
          onChangeText={setName}
          placeholderTextColor="rgba(245, 245, 245, 0.5)"
        />
        <TextInput
          style={styles.input}
          placeholder="email:"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
          placeholderTextColor="rgba(245, 245, 245, 0.5)"
        />
        <TextInput
          style={styles.input}
          placeholder="número de telefone:"
          keyboardType="phone-pad"
          value={phone}
          onChangeText={setPhone}
          placeholderTextColor="rgba(245, 245, 245, 0.5)"
        />
        <TextInput
          style={styles.input}
          placeholder="data de nascimento:"
          value={birthDate}
          onChangeText={setBirthDate}
          placeholderTextColor="rgba(245, 245, 245, 0.5)"
        />
        <TextInput
          style={styles.input}
          placeholder="cidade:"
          value={city}
          onChangeText={setCity}
          placeholderTextColor="rgba(245, 245, 245, 0.5)"
        />
        <TextInput
          style={styles.input}
          placeholder="senha:"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          placeholderTextColor="rgba(245, 245, 245, 0.5)"
        />
        <TextInput
          style={styles.input}
          placeholder="confirmar senha:"
          secureTextEntry
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          placeholderTextColor="rgba(245, 245, 245, 0.5)"
        />

        <View style={styles.radioContainer}>
          <TouchableOpacity
            style={styles.radioOption}
            onPress={() => handleRadioPress('chef')}
          >
            <Image
              source={userType === 'chef' ? require('../../assets/icons/Circuloativo.png') : require('../../assets/icons/Circulo.png')}
              style={styles.radioImage}
            />
            <Text style={styles.radioText}>Sou um Chef</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.radioOption}
            onPress={() => handleRadioPress('recruiter')}
          >
            <Image
              source={userType === 'recruiter' ? require('../../assets/icons/Circuloativo.png') : require('../../assets/icons/Circulo.png')}
              style={styles.radioImage}
            />
            <Text style={styles.radioText}>Sou um Contratante</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.radioOption}
            onPress={() => handleRadioPress('establishment')}
          >
            <Image
              source={userType === 'establishment' ? require('../../assets/icons/Circuloativo.png') : require('../../assets/icons/Circulo.png')}
              style={styles.radioImage}
            />
            <Text style={styles.radioText}>Sou um Estabelecimento</Text>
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
    marginTop: 30,
    marginBottom: 40,
  },
  formContainer: {
    paddingBottom: 60,
    alignItems: 'center',
    flexGrow: 1,
  },
  input: {
    width: '90%',
    backgroundColor: '#2A2A2A',
    paddingVertical: 18,
    paddingHorizontal: 16,
    borderRadius: 10,
    marginBottom: 15,
    fontSize: 16,
    color: '#F5F5F5',
  },
  radioContainer: {
    marginTop: 16,
    marginBottom: 32,
    flexDirection: 'column',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  radioOption: {
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioImage: {
    width: 24, // Tamanho da imagem, você pode ajustar conforme necessário
    height: 24,
    marginRight: 8,
  },
  radioText: {
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
  },
  button: {
    width: 280,
    height: 60,
    backgroundColor: '#fff',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  buttonText: {
    color: '#000',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
