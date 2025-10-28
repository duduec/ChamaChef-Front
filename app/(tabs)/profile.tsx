import { Ionicons } from '@expo/vector-icons'; // adicionado
import React, { useState } from 'react';
import { Image, Modal, Pressable, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function ProfileScreen() {
  const [bannerUrl] = useState('https://via.placeholder.com/1200x400/264653/ffffff?text=Banner');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null); // inicializado como null para mostrar ícone por padrão
  const [modalVisible, setModalVisible] = useState(false);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.bannerWrapper}>
        <Image source={{ uri: bannerUrl }} style={styles.banner} resizeMode="cover" />
      </View>

      <View style={styles.profileWrapper}>
        <View style={styles.avatarContainer}>
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Ionicons name="person" size={64} color="#1E1E1E" /> {/* ícone com a cor do fundo do app */}
            </View>
          )}
        </View>

        <View style={styles.infoContainer}>
          <Text style={styles.title}>Nome do Usuário</Text>

          {/* idade e cidade (placeholders — serão preenchidos pela API) */}
          <View style={styles.metaRow}>
            <Text style={styles.metaText}>28 anos</Text>
            <Text style={styles.metaSeparator}>•</Text>
            <Text style={styles.metaText}>São Paulo</Text>
          </View>

          {/* biografia de exemplo (substituir pela API depois) */}
          <Text style={styles.bio}>
            Esta é uma biografia de exemplo. Aqui o usuário poderá descrever suas experiências, especialidades e uma breve apresentação.
          </Text>

          {/* botão Editar Perfil agora abaixo da biografia */}
          <TouchableOpacity style={styles.editButton} onPress={() => setModalVisible(true)}>
            <Text style={styles.editButtonText}>Editar Perfil</Text>
          </TouchableOpacity>
        </View>
      </View>

      <Modal
        animationType="fade"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setModalVisible(false)}>
          <Pressable style={styles.modalCard} onPress={() => { /* impede fechamento ao tocar dentro */ }}>
            <View style={styles.modalHeader}>
              {/* X à esquerda */}
              <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.closeButton}>
                <Text style={styles.closeButtonText}>X</Text>
              </TouchableOpacity>

              {/* Título à direita */}
              <Text style={styles.modalTitle}>Editar Perfil</Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Mudar foto de Capa</Text>
              {/* subtítulo removido */}
              <TouchableOpacity style={styles.sectionButton} onPress={() => console.log('Mudar Banner')}>
                <Text style={styles.sectionButtonText}>Selecionar Foto</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.divider} />

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Mudar foto de Perfil</Text>
              {/* subtítulo removido */}
              <TouchableOpacity style={styles.sectionButton} onPress={() => console.log('Mudar Perfil')}>
                <Text style={styles.sectionButtonText}>Selecionar Foto</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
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
    borderWidth: 0,               // sem borda
    borderColor: 'transparent',
    overflow: 'hidden',
    marginTop: -70, // metade da altura do avatar -> metade sobre o banner, metade fora
    backgroundColor: '#FFFFFF',   // fundo branco para o avatar/placeholder
    // sombra mais sutil
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 2,
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  avatarPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF', // fundo branco do placeholder
  },
  infoContainer: {
    marginTop: 16,
    alignItems: 'center',
    paddingHorizontal: 20,
  },

  // novos estilos ajustados
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,     // mais próximo do nome
    marginBottom: 6,  // pequeno espaço antes da bio
  },
  metaText: {
    color: 'rgba(245,245,245,0.45)', // menos destaque
    fontSize: 13,                    // um pouco menor
    fontWeight: '400',               // peso mais leve
  },
  metaSeparator: {
    color: 'rgba(245,245,245,0.45)',
    marginHorizontal: 8,
  },
  bio: {
    color: '#d0d0d0',
    fontSize: 14,
    textAlign: 'center',
    marginHorizontal: 12,
    marginTop: 10,   // espaço um pouco maior antes da biografia
    marginBottom: 12,
    lineHeight: 20,
  },

  title: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 2, // reduzido para aproximar a meta do nome
  },
  desc: {
    color: '#b0b0b0',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 12,
  },
  editButton: {
    backgroundColor: '#FFFFFF', // fundo branco
    paddingHorizontal: 12,      // reduzido (antes 24)
    paddingVertical: 8,         // reduzido (antes 12)
    borderRadius: 8,           
    marginTop: 12,
    width: '40%',               // menor (antes 60%)
    alignItems: 'center',
  },
  editButtonText: {
    color: '#000000',           
    fontWeight: '700',
    fontSize: 14,               // reduzido (antes 16)
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)', // fundo escuro cobrindo a tela inteira
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 320, // reduzido para deixar o modal mais fino (antes 360)
    backgroundColor: '#1E1E1E', // mesma paleta escura do fundo
    borderRadius: 12,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-start', // mantém X à esquerda
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a2a',
    backgroundColor: '#1E1E1E',
    position: 'relative', // permite título absoluto centralizado
  },
  modalTitle: {
    position: 'absolute',
    left: 0,
    right: 0,
    textAlign: 'center', // título centralizado dentro do header
    fontSize: 18,
    fontWeight: '700',
    color: '#F5F5F5',
  },
  closeButton: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    zIndex: 2,
  },
  closeButtonText: {
    color: '#F5F5F5',
    fontWeight: '700',
    fontSize: 18,
  },

  section: {
    paddingHorizontal: 16,
    paddingVertical: 18,        // um pouco mais de espaço vertical
    backgroundColor: '#1E1E1E',
    alignItems: 'center',       // centraliza título e botão
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F5F5F5',
    marginBottom: 10,           // reduzido (antes 18) para diminuir distância
  },
  sectionDesc: {
    fontSize: 13,
    color: '#b0b0b0',
    marginBottom: 10,
  },
  sectionButton: {
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 8,               // reduzido (antes 12) para diminuir distância
    width: '90%',
    maxWidth: 280,
    alignItems: 'center',
  },
  sectionButtonText: {
    color: '#000000',           // texto preto
    fontWeight: '700',
    fontSize: 15,
  },
  divider: {
    height: 1,
    backgroundColor: '#2a2a2a',
  },
});