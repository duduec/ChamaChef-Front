import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import Octicons from '@expo/vector-icons/Octicons';
import { useRouter } from 'expo-router';
import React from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function SettingsScreen({ onBackPress }: { onBackPress?: () => void } = {}) {
  const router = useRouter();
  // Espaçamentos visuais: primeiro item logo abaixo do título; último mais afastado

  const handleBack = () => {
    // Mantém o padrão usado em Plans: voltar para Home das tabs
    if (onBackPress) {
      onBackPress();
    } else {
      router.replace('/(tabs)/home');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Máscara superior para que a lista passe por baixo sem invadir a área do título */}
      <View style={styles.topMask} pointerEvents="none" />
      <TouchableOpacity style={styles.backBtn} onPress={handleBack} accessibilityLabel="Voltar">
        <Octicons name="chevron-left" size={28} color="#FFFFFF" />
      </TouchableOpacity>
      {/* Título semelhante à tela de Planos */}
      <View style={styles.titleOverlay} pointerEvents="none">
        <Text style={styles.screenTitle}>Configurações</Text>
      </View>

      {/* Conteúdo com botões centralizados */}
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.listTopOffset} />
        <View style={styles.separator} />
        <View style={styles.actionRowFull}>
          <View style={styles.actionLeft}>
            <Octicons name="mail" size={22} color="#E76F51" style={styles.actionIcon} />
            <Text style={styles.actionLabel}>Trocar e-mail</Text>
          </View>
          <TouchableOpacity style={styles.arrowBtn} activeOpacity={0.85} onPress={() => router.push('/settings/change-email')}>
            <Octicons name="chevron-right" size={28} color="#E76F51" />
          </TouchableOpacity>
        </View>
        <View style={styles.separator} />
        <View style={styles.actionRowFull}>
          <View style={styles.actionLeft}>
            <Octicons name="lock" size={22} color="#E76F51" style={styles.actionIcon} />
            <Text style={styles.actionLabel}>Trocar senha</Text>
          </View>
          <TouchableOpacity style={styles.arrowBtn} activeOpacity={0.85} onPress={() => router.push('/settings/change-password')}>
            <Octicons name="chevron-right" size={28} color="#E76F51" />
          </TouchableOpacity>
        </View>
        <View style={styles.separator} />
        <View style={styles.actionRowFull}>
          <View style={styles.actionLeft}>
            <MaterialCommunityIcons name="account-voice" size={22} color="#E76F51" style={styles.actionIcon} />
            <Text style={styles.actionLabel}>Suporte</Text>
          </View>
          <TouchableOpacity style={styles.arrowBtn} activeOpacity={0.85} onPress={() => router.push('/settings/support')}>
            <Octicons name="chevron-right" size={28} color="#E76F51" />
          </TouchableOpacity>
        </View>
        <View style={styles.separator} />
        <View style={styles.actionRowFull}>
          <View style={styles.actionLeft}>
            <Octicons name="x" size={22} color="#E76F51" style={styles.actionIcon} />
            <Text style={styles.actionLabel}>Excluir conta</Text>
          </View>
          <TouchableOpacity style={styles.arrowBtn} activeOpacity={0.85} onPress={() => router.push('/settings/delete-account')}>
            <Octicons name="chevron-right" size={28} color="#E76F51" />
          </TouchableOpacity>
        </View>
        <View style={styles.separator} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1E1E',
    paddingTop: 96,
  },
  backBtn: {
    position: 'absolute',
    top: 80,
    left: 20,
    padding: 8,
    zIndex: 2,
  },
  titleOverlay: {
    position: 'absolute',
    top: 128,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 2,
  },
  screenTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 24,
    paddingTop: 24,
  },
  listTopOffset: {
    height: 84,
  },
  btn: {
    height: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    width: '92%',
  },
  btnSpacing: {
    marginTop: 36,
  },
  btnWhite: {
    backgroundColor: '#FFFFFF',
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#FFFFFF',
    width: '92%',
    alignSelf: 'center',
    marginVertical: 28,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
    gap: 8,
  },
  actionLabel: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'left',
  },
  actionIcon: {
    marginRight: 6,
  },
  maskDots: {
    marginLeft: 8,
    color: '#d0d0d0',
    fontSize: 16,
    letterSpacing: 2,
  },
  btnText: {
    color: '#111',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    width: '100%',
  },
  btnTextDark: {
    color: '#111',
  },
  actionRowFull: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '92%',
    alignSelf: 'center',
    marginBottom: 4,
    backgroundColor: 'transparent',
    height: 52,
    paddingHorizontal: 8,
  },
  actionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  arrowBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topMask: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 180, // cobre a área do header + título
    backgroundColor: '#1E1E1E',
    zIndex: 1,
  },
});
