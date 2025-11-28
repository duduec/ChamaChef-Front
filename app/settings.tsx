import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import Octicons from '@expo/vector-icons/Octicons';
import { useRouter } from 'expo-router';
import React from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

type SettingsScreenProps = {
  onBackPress?: () => void;
  onOpenChangePassword?: () => void;
  onOpenSupport?: () => void;
  onOpenDeleteAccount?: () => void;
};

export default function SettingsScreen({ onBackPress, onOpenChangePassword, onOpenSupport, onOpenDeleteAccount }: SettingsScreenProps) {
  const router = useRouter();

  const handleBack = () => {
    if (onBackPress) return onBackPress();
    router.replace('/(tabs)/home');
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Máscara superior para que a lista passe por baixo sem invadir a área do título */}
      <View style={styles.topMask} pointerEvents="none" />
      
      <View style={styles.headerOverlay}>
        <View style={styles.headerTitleRow}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={handleBack}
            accessibilityLabel="Voltar"
          >
            <Octicons name="x" size={28} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.screenTitle}>Configurações</Text>
          <View style={styles.backBtnPlaceholder} />
        </View>
      </View>

      {/* Conteúdo com botões centralizados */}
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.listTopOffset} />
        <View style={styles.actionRowFull}>
          <TouchableOpacity style={styles.actionLeft} activeOpacity={0.85} onPress={onOpenChangePassword}>
            <Octicons name="lock" size={22} color="#E76F51" style={styles.actionIcon} />
            <Text style={styles.actionLabel}>Trocar senha</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.arrowBtn} activeOpacity={0.85} onPress={onOpenChangePassword}>
            <Octicons name="chevron-right" size={28} color="#E76F51" />
          </TouchableOpacity>
        </View>
        <View style={styles.itemSeparator} />
        <View style={styles.actionRowFull}>
          <TouchableOpacity style={styles.actionLeft} activeOpacity={0.85} onPress={onOpenSupport}>
            <MaterialCommunityIcons name="account-voice" size={22} color="#E76F51" style={styles.actionIcon} />
            <Text style={styles.actionLabel}>Suporte</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.arrowBtn} activeOpacity={0.85} onPress={onOpenSupport}>
            <Octicons name="chevron-right" size={28} color="#E76F51" />
          </TouchableOpacity>
        </View>
        <View style={styles.itemSeparator} />
        <View style={styles.actionRowFull}>
          <TouchableOpacity style={styles.actionLeft} activeOpacity={0.85} onPress={onOpenDeleteAccount}>
            <Octicons name="x" size={22} color="#E76F51" style={styles.actionIcon} />
            <Text style={styles.actionLabel}>Excluir conta</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.arrowBtn} activeOpacity={0.85} onPress={onOpenDeleteAccount}>
            <Octicons name="chevron-right" size={28} color="#E76F51" />
          </TouchableOpacity>
        </View>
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
  headerOverlay: {
    position: 'absolute',
    top: 80,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 2,
    backgroundColor: '#1E1E1E',
    paddingHorizontal: 20,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  backBtn: {
    padding: 8,
  },
  backBtnPlaceholder: {
    width: 44,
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
    height: 110,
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
  itemSeparator: {
    width: '80%',
    alignSelf: 'center',
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    marginVertical: 0,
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
