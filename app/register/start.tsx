import React from 'react';
import { View, Image, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';

export default function StartScreen() {
  return (
    <View style={styles.container}>
      <Image
        source={require('../../assets/images/RegisterChef.png')} // imagem do chef
        style={styles.image}
        resizeMode="contain"
      />

      <TouchableOpacity
        style={styles.button}
        onPress={() => router.push('/register/cozinheiro')}
      >
        <Text style={styles.buttonText}>Sou um Chef</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.button}
        onPress={() => router.push('/register/contratante')}
      >
        <Text style={styles.buttonText}>Preciso de um Chef</Text>
      </TouchableOpacity>

      <Image
        source={require('../../assets/images/RegisterContratante.png')} // imagem do cliente
        style={styles.image}
        resizeMode="contain"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9F9F6',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  image: {
    width: 500,
    height: 200,
    marginVertical: 20,
  },
  button: {
    backgroundColor: '#ed6c43',
    width: '80%',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 36,
    borderRadius: 12,
    marginVertical: 10,
  },
  buttonText: {
    color: '#fffefb',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
