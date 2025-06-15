import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';

export default function PasswordResetConfirmationScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      {/* Botão de voltar */}
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => router.replace('/login')}
      >
        <Image
          source={require('../../assets/icons/Voltar.png')}
          style={styles.backImage}
        />
      </TouchableOpacity>

      {/* Texto principal */}
      <Text style={styles.title}>
        Fique tranquilo, chef! Um link para redefinição de senha foi enviado para o seu email
      </Text>

      {/* Espaço para imagem que você vai adicionar depois */}
      <View style={styles.imagePlaceholder}>
        {/* Exemplo de imagem: */}
        <Image source={require('../../assets/images/CCbrancotransparente.png')} style={styles.image} />
        {/* <Image source={require('../assets/sua-imagem.png')} style={styles.image} /> */}
      </View>

      {/* Botão: "Não recebi o link" */}
      <TouchableOpacity
        style={styles.button}
        onPress={() => router.replace('/redefinir_senha/esqueceu_senha')}
      >
        <Text style={styles.buttonText}>Não recebi o link</Text>
      </TouchableOpacity>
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
    marginTop: 120,
    paddingHorizontal: 16,
  },

  imagePlaceholder: {
    width: '100%',
    height: 200,
    marginTop: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
    resizeMode: 'contain',
  },

  button: {
    width: 280,
    height: 60,
    backgroundColor: '#fff',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 60,
  },

  buttonText: {
    color: '#000',
    fontSize: 18,
    fontWeight: 'bold',
  },
});