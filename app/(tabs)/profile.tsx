import React, { useState } from 'react';
import { Image, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function ProfileScreen() {
  const [bannerUrl] = useState('https://via.placeholder.com/1200x400/264653/ffffff?text=Banner');
  const [avatarUrl] = useState('https://via.placeholder.com/200/ffffff/000000?text=Avatar');

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.bannerWrapper}>
        <Image source={{ uri: bannerUrl }} style={styles.banner} resizeMode="cover" />
      </View>

      <View style={styles.profileWrapper}>
        <View style={styles.avatarContainer}>
          <Image source={{ uri: avatarUrl }} style={styles.avatar} />
        </View>

        <View style={styles.infoContainer}>
          <Text style={styles.title}>Nome do Usuário</Text>
          <TouchableOpacity style={styles.editButton} onPress={() => console.log('Editar Perfil')}>
            <Text style={styles.editButtonText}>Editar Perfil</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1E1E',
  },
  bannerWrapper: {
    width: '100%',
    height: 140, // reduzido de 200 para 140
    backgroundColor: '#2a2a2a',
  },
  banner: {
    width: '100%',
    height: '100%',
  },
  profileWrapper: {
    alignItems: 'center',
    paddingTop: 0, // ajustado
    marginTop: 0,  // ajustado para fluxo normal; avatar fará a sobreposição
  },
  avatarContainer: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 4,
    borderColor: '#1E1E1E',
    overflow: 'hidden',
    marginTop: -70, // metade da altura do avatar -> metade sobre o banner, metade fora
    backgroundColor: '#fff',
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  infoContainer: {
    marginTop: 16,
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  title: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 4,
  },
  desc: {
    color: '#b0b0b0',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 12,
  },
  editButton: {
    backgroundColor: '#E76F51',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  editButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
});