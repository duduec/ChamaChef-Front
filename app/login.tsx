import { View, Text, TextInput, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { Link } from 'expo-router';

export const options = {
  headerShown: false,
};

export const navigationOptions = {
  title: '',
  headerShown: false,
};

export default function LoginScreen() {
  return (
    <View style={styles.container}>
  <Image
    source={require('../assets/images/PratoLogin.png')}
    style={styles.image}
    resizeMode="contain"
  />
  <Text style={styles.title}>Olá, Chef!</Text>

      <TextInput placeholder="email" style={styles.input} placeholderTextColor="#7e7e7e" />
      <TextInput
        placeholder="senha"
        style={styles.input}
        secureTextEntry
        placeholderTextColor="#7e7e7e"
      />

      <Text style={styles.forgotPassword}>esqueceu a senha?</Text>

      <TouchableOpacity style={styles.button}>
        <Link href="/home">
          <Text style={styles.buttonText}>Entrar</Text>
        </Link>
      </TouchableOpacity>

      <View style={styles.registerContainer}>
        <Text style={styles.registerText}>Não tem uma conta? </Text>
        <Link href="/register/start">
          <Text style={styles.registerLink}>Criar Conta</Text>
        </Link>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9F9F6',
    paddingHorizontal: 24,
    paddingTop: 60, 
  },
  image: {
    width: 500,
    height: 100,
    alignSelf: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1d1d1d',
    textAlign: 'center',
    marginBottom: 32,
  },
  input: {
    width: '100%',
    backgroundColor: '#F2EFE9',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    marginBottom: 12,
    fontSize: 16,
    marginTop: 15,
    borderWidth: 1.5,
    borderColor: '#E5E5E5',
  },
  forgotPassword: {
    alignSelf: 'flex-end',
    marginBottom: 24,
    color: '#6b6b6b',
    fontSize: 13,
  },
  button: {
    backgroundColor: '#ed6c43',
    paddingVertical: 18,
    paddingHorizontal: 1,
    borderRadius: 12,
    marginBottom: 24,
    marginTop: 100,
    width: '100%',
    alignItems: 'center',
  },
  buttonText: {
    color: '#fffefb',
    fontSize: 16,
    fontWeight: 'bold',
  },
  registerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignSelf: 'center',
  },  
  registerText: {
    color: '#333',
    fontSize: 14,
    textAlign: 'center',
  },
  registerLink: {
    color: '#2b7a78',
    fontWeight: 'bold',
    fontSize: 14,
  },
});