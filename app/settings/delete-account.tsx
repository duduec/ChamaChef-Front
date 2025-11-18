import Octicons from '@expo/vector-icons/Octicons';
import { useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../services/api';

export default function DeleteAccountScreen({ onBackPress }: { onBackPress?: () => void }) {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [deleting, setDeleting] = useState(false);

  const goBack = () => {
    if (onBackPress) return onBackPress();
    router.replace('/settings');
  };

  const performDeletion = useCallback(async () => {
    if (!user?.id) {
      Alert.alert('Erro', 'Não foi possível identificar sua conta para exclusão.');
      return;
    }
    setDeleting(true);
    try {
      await api.delete(`/users/${user.id}`);
      await signOut();
      Alert.alert('Conta excluída', 'Seus dados foram removidos. Esperamos te ver novamente!', [
        {
          text: 'OK',
          onPress: () => router.replace('/login'),
        },
      ]);
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível excluir sua conta agora. Tente novamente em instantes.');
    } finally {
      setDeleting(false);
    }
  }, [router, signOut, user?.id]);

  const handleDelete = useCallback(() => {
    Alert.alert(
      'Excluir conta',
      'Esta ação é irreversível. Deseja prosseguir?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Excluir', style: 'destructive', onPress: performDeletion },
      ],
      { cancelable: true }
    );
  }, [performDeletion]);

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
          <TouchableOpacity
            style={[styles.deleteBtn, deleting && { opacity: 0.7 }]}
            onPress={handleDelete}
            activeOpacity={0.85}
            accessibilityLabel="Queimar os meus dados"
            disabled={deleting}
          >
            {deleting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.deleteBtnText}>Queimar os meus dados</Text>
            )}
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
