import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [isEmailInvalid, setIsEmailInvalid] = useState(false);

  const handleAdvance = () => {
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setIsEmailInvalid(true);
      return;
    }
    router.push('/redefinir_senha/confirmar_link');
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
        <View style={styles.inputWrapper}>
          <TextInput
            placeholder="email:"
            placeholderTextColor="rgba(245, 245, 245, 0.5)"
            style={[styles.input, isEmailInvalid && styles.errorBorder]}
            value={email}
            onChangeText={text => {
              setEmail(text);
              setIsEmailInvalid(false);
            }}
            autoCapitalize="none"
            keyboardType="email-address"
            onBlur={() => setIsEmailInvalid(!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))}
          />
        </View>
      </View>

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
    paddingTop: 50,
    alignItems: 'center',
  },

  backButton: {
    position: 'absolute',
    top: 40,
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
    marginTop: 40,
  },

  formContainer: {
    width: '100%',
    marginTop: 150,
    alignItems: 'center',
  },

  inputWrapper: {
    width: '90%',
    position: 'relative',
    alignSelf: 'center',
    marginBottom: 20,
  },

  input: {
    width: '100%',
    backgroundColor: '#2A2A2A',
    paddingVertical: 20,
    paddingHorizontal: 16,
    borderRadius: 10,
    fontSize: 16,
    color: '#F5F5F5',
    marginBottom: 0,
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

  errorBorder: {
    borderColor: 'rgb(255, 65, 65)',
    borderWidth: 1,
  },
});