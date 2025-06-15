import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');

  const handleSubmit = () => {
    if (!email) {
      Alert.alert('Erro', 'Por favor, insira seu e-mail');
      return;
    }

    // Adicionar a lógica para envio de e-mail de recuperação
    Alert.alert('Sucesso', 'Instruções enviadas para seu e-mail!');
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={() => router.replace('/login')}>
        <Image
          source={require('../../assets/icons/Voltar.png')}
          style={styles.backImage}
        />
      </TouchableOpacity>

      <Text style={styles.title}>Esqueceu a senha?</Text>

      <View style={styles.formContainer}>
        <TextInput
          placeholder="email:"
          placeholderTextColor="rgba(245, 245, 245, 0.5)"
          style={styles.input}
          value={email}
          onChangeText={setEmail}
        />
      </View>

      <View style={styles.bottomContainer}>
        <TouchableOpacity style={styles.button} onPress={() => router.push('/redefinir_senha/confirmar_link')}>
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
    paddingTop: 50,
    alignItems: 'center',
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
    marginTop: 80,
  },

  formContainer: {
    width: '100%',
    marginTop: 150,
    alignItems: 'center',
  },

  input: {
    width: '90%',
    backgroundColor: '#2A2A2A',
    paddingVertical: 20,
    paddingHorizontal: 16,
    borderRadius: 10,
    fontSize: 16,
    color: '#F5F5F5',
    marginBottom: 20,
  },

  button: {
    width: 280,
    height: 60,
    backgroundColor: '#fff',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },

  bottomContainer: {
    position: 'absolute',
    bottom: 95,
    left: 0,
    right: 0,
    alignItems: 'center',
  },

  buttonText: {
    color: '#000',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
