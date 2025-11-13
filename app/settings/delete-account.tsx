import Octicons from '@expo/vector-icons/Octicons';
import { useRouter } from 'expo-router';
import React from 'react';
import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function DeleteAccountScreen({ onBackPress }: { onBackPress?: () => void }) {
  const router = useRouter();

  const goBack = () => {
    if (onBackPress) return onBackPress();
    router.replace('/settings');
  };

  const handleDelete = () => {
    // TODO: integrar com API de exclusão de conta
    console.log('Solicitação de exclusão de conta acionada');
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topMask} pointerEvents="none" />
      <TouchableOpacity style={styles.backBtn} onPress={goBack} accessibilityLabel="Voltar">
        <Octicons name="chevron-left" size={28} color="#FFFFFF" />
      </TouchableOpacity>
      {/* Título removido conforme pedido */}

      <View style={styles.contentWrapper}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Excluir Conta</Text>
          <Text style={styles.cardDescription}>
            Esta ação é irreversível. Ao excluir sua conta, todos os seus dados, publicações e configurações
            serão removidos permanentemente e não poderão ser recuperados. Queime os seus dados somente se você tem certeza.
          </Text>
          <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete} activeOpacity={0.85} accessibilityLabel="Queimar os meus dados">
            <Text style={styles.deleteBtnText}>Queimar os meus dados</Text>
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
    paddingTop: 96,
  },
  topMask: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 160,
    backgroundColor: '#1E1E1E',
    zIndex: 1,
  },
  backBtn: {
    position: 'absolute',
    top: 80,
    left: 20,
    padding: 8,
    zIndex: 2,
  },
  // Título removido
  contentWrapper: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    backgroundColor: '#2A2A2A',
    borderRadius: 18,
    paddingVertical: 28,
    paddingHorizontal: 20,
    // removido marginTop para centralização
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
    width: '92%',
    maxWidth: 420,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 12,
    textAlign: 'center',
  },
  cardDescription: {
    color: '#CCCCCC',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 24,
    textAlign: 'center',
    alignSelf: 'center',
    maxWidth: '92%', // ampliado mais um pouco
  },
  deleteBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: '#E76F51',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
