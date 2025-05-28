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
        <Link href="/register/register">
          <Text style={styles.registerLink}>Criar Conta</Text>
        </Link>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1E1E',
    paddingHorizontal: 24,
    paddingTop: 120, // Aumenta para jogar o título mais para cima
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF', // Branco como no Figma
    textAlign: 'center',
    marginBottom: 170, // Dá mais espaço para os inputs
  },
  input: {
    width: '100%',
    backgroundColor: '#F2EFE9',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    marginBottom: 12,
    fontSize: 16,
    borderWidth: 1.5,
    borderColor: '#E5E5E5',
  },
  forgotPassword: {
    alignSelf: 'flex-start',
    marginBottom: 250,
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 13,
  },
  button: {
    backgroundColor: '#E76F51',
    paddingVertical: 18,
    paddingHorizontal: 64,
    borderRadius: 10,
    marginBottom: 24,
    width: '100%',
    alignItems: 'center',
    
  },
  buttonText: {
    color: '#fffefb',
    fontSize: 18,
    fontWeight: 'bold',
  },
  registerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignSelf: 'center',
  },  
  registerText: {
    color: '#FFFFFF',
    fontSize: 14,
    textAlign: 'center',
  },
  registerLink: {
    color: '#2b7a78',
    fontWeight: 'bold',
    fontSize: 14,
  },
});
