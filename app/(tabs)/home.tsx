// app/home.tsx
import { useRouter } from 'expo-router';
import React from 'react';
import { useRegisterFlowDetector } from '../../hooks/useRegisterFlowDetector';

import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

export default function HomeScreen() {
  const router = useRouter();
  // Hook para detectar saída do fluxo de registro
  const { isRegisterScreen } = useRegisterFlowDetector('/home');

  return (
    <View style={styles.container}>
      {/* Botão X para voltar à tela inicial */}
      <TouchableOpacity style={styles.closeButton} onPress={() => router.replace('/') }>
        <Text style={styles.closeButtonText}>×</Text>
      </TouchableOpacity>
      {/* Top Header */}
      <View style={styles.header}>
        <TouchableOpacity>
          <Image source={require('../../assets/icons/Menu.png')} style={styles.icon} />
        </TouchableOpacity>
        <TouchableOpacity>
          <Image source={require('../../assets/icons/Notificacao.png')} style={styles.icon} />
        </TouchableOpacity>
      </View>

      {/* Feed Scroll */}
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Post 1 */}
        <View style={styles.post}>
          <View style={styles.postHeader}>
            <Image
              source={require('../../assets/images/Jacquin.png')}
              style={styles.avatar}
            />
            <View>
              <Text style={styles.name}>Érick Jacquin</Text>
              <Text style={styles.timestamp}>14 de abril de 2023 às 17:20</Text>
            </View>
          </View>
          <Text style={styles.content}>
            Ontem consegui uma vaga no restaurante President!{'\n'}Estou muito feliz!
          </Text>
          <Image
            source={require('../../assets/images/President.png')}
            style={styles.postImage}
          />
          <View style={styles.likeRow}>
            <Image
              source={require('../../assets/icons/Curtida.png')}
              style={styles.likeIcon}
            />
            <Text style={styles.likeCount}>36</Text>
          </View>
        </View>

        {/* Post 2 */}
        <View style={styles.post}>
          <View style={styles.postHeader}>
            <Image
              source={require('../../assets/images/manu.png')}
              style={styles.avatar}
            />
            <View>
              <Text style={styles.name}>Manu Buffara</Text>
              <Text style={styles.timestamp}>15 de fevereiro de 2025 às 23:45</Text>
            </View>
          </View>
          <Text style={styles.content}>
            Ontem, durante o evento corporativo no meu restaurante,
            tiraram esta foto minha e vim aqui compartilhar com vocês!
          </Text>
          <Image
            source={require('../../assets/images/manu-post.png')}
            style={styles.postImage}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1E1E',
    paddingTop: 60,
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  icon: {
    width: 24,
    height: 24,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  post: {
    marginBottom: 30,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginRight: 10,
  },
  name: {
    fontWeight: 'bold',
    color: '#fff',
  },
  timestamp: {
    fontSize: 12,
    color: '#aaa',
  },
  content: {
    color: '#fff',
    marginBottom: 8,
  },
  postImage: {
    width: '100%',
    height: 220,
    borderRadius: 8,
    resizeMode: 'cover',
  },
  likeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  likeIcon: {
    width: 24,
    height: 24,
  },
  likeCount: {
    color: '#fff',
    marginLeft: 6,
  },
  closeButton: {
    position: 'absolute',
    top: 20,
    left: 0,
    right: 0,
    zIndex: 10,
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#fff',
    fontSize: 36,
    fontWeight: 'bold',
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 20,
    width: 44,
    height: 44,
    textAlign: 'center',
    lineHeight: 44,
  },
});

