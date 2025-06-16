import React, { useState } from 'react';
import {
  Alert,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
} from 'react-native';
import { TextInput } from 'react-native';
import { TextInputMask } from 'react-native-masked-text'; // 👈 já está importado
import { useRouter } from 'expo-router';

export default function RegisterStartScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [city, setCity] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [userType, setUserType] = useState<'chef' | 'recruiter' | 'establishment' | undefined>(undefined);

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

    const data = { name, email, phone, birthDate, city, password, userType };

    if (userType === 'chef') {
      router.push({ pathname: '/register/cozinheiro', params: data });
    } else {
      router.push({ pathname: '/register/contratante', params: data });
    }
  };

  const handleUserTypeSelect = (type: 'chef' | 'recruiter' | 'establishment') => {
    setUserType(prev => (prev === type ? undefined : type));
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={() => router.replace('/login')}>
        <Image source={require('../../assets/icons/Voltar.png')} style={styles.backImage} />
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

        {/* ⬇️ TELEFONE COM MÁSCARA */}
        <TextInputMask
          type={'cel-phone'}
          options={{
            maskType: 'BRL',
            withDDD: true,
            dddMask: '(99) ',
          }}
          style={styles.input}
          placeholder="número de telefone:"
          placeholderTextColor="rgba(245, 245, 245, 0.5)"
          keyboardType="phone-pad"
          value={phone}
          onChangeText={setPhone}
        />

        {/* ⬇️ DATA DE NASCIMENTO COM MÁSCARA */}
        <TextInputMask
          type={'datetime'}
          options={{
            format: 'DD/MM/YYYY',
          }}
          value={birthDate}
          onChangeText={setBirthDate}
          style={styles.input}
          placeholder="data de nascimento:"
          placeholderTextColor="rgba(245, 245, 245, 0.5)"
          keyboardType="numeric"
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
          {['chef', 'recruiter', 'establishment'].map((type) => (
            <TouchableOpacity
              key={type}
              style={styles.radioOption}
              onPress={() => handleUserTypeSelect(type as any)}
            >
              <Image
                source={
                  userType === type
                    ? require('../../assets/icons/Circuloativo.png')
                    : require('../../assets/icons/Circulo.png')
                }
                style={styles.radioImage}
              />
              <Text style={styles.radioText}>
                {type === 'chef'
                  ? 'Sou um chef'
                  : type === 'recruiter'
                  ? 'Sou um contratante'
                  : 'Sou um estabelecimento'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <View style={styles.bottomContainer}>
        <TouchableOpacity style={styles.button} onPress={handleAdvance}>
          <Text style={styles.buttonText}>Avançar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1E1E',
    paddingHorizontal: 24,
    paddingTop: 70,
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
    marginBottom: 30,
  },
  formContainer: {
    paddingBottom: 120,
    alignItems: 'center',
  },
  input: {
    width: '90%',
    backgroundColor: '#2A2A2A',
    paddingVertical: 20,
    paddingHorizontal: 16,
    borderRadius: 10,
    marginBottom: 15,
    fontSize: 16,
    color: '#F5F5F5',
  },
  radioContainer: {
    marginTop: 10,
    marginBottom: 20,
    flexDirection: 'column',
    alignSelf: 'center',
  },
  radioOption: {
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioImage: {
    width: 24,
    height: 24,
    marginRight: 8,
  },
  radioText: {
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 50,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  button: {
    width: 280,
    height: 60,
    backgroundColor: '#fff',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  buttonText: {
    color: '#000',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
