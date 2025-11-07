import Octicons from '@expo/vector-icons/Octicons';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Dimensions, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function PlansScreen() {
  const router = useRouter();
  const { height: SCREEN_HEIGHT } = Dimensions.get('window');
  const [cardsHeight, setCardsHeight] = useState(0);
  const [spacer, setSpacer] = useState(0);
  // Reserva fixa para que os cards nunca subam por baixo do título "Planos"
  const HEADER_GUARD = 56;
  const plans = useMemo(() => ([
    { id: 'plano1', title: 'Entrada', desc: 'Comece a ser visto e ative seu perfil no mercado', price: 'R$9,99' },
    { id: 'plano2', title: 'Degustação', desc: 'Ganhe mais visibilidade e aumente suas chances', price: 'R$19,99' },
    { id: 'plano3', title: 'Prato Principal', desc: 'Máximo destaque, você nas primeiras posições', price: 'R$29,99' },
  ]), []);

  useEffect(() => {
    // Posiciona os cards para baixo; deixa uma folga do fundo para "subir um pouco" o conjunto.
    // container tem paddingTop: 96; reservamos mais HEADER_GUARD no conteúdo para não sobrepor o título
    // content tem paddingBottom: 24.
    const topChrome = 96 + HEADER_GUARD;
    const bottomPadding = 24;
  const raiseOffset = -12; // desce um pouco (aumenta o espaçador em 12px)
    const available = SCREEN_HEIGHT - topChrome - bottomPadding;
    const s = Math.max(0, available - cardsHeight - raiseOffset);
    setSpacer(s);
  }, [SCREEN_HEIGHT, cardsHeight]);

  return (
    <SafeAreaView style={styles.container}>
      {/* Máscara superior para que o conteúdo passe por baixo sem invadir a área do título */}
      <View style={styles.topMask} pointerEvents="none" />
      {/* Botão de voltar igual ao da tela de registro */}
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => router.replace('/(tabs)/home')}
        accessibilityRole="button"
        accessibilityLabel="Voltar para a Home"
      >
        <Octicons name="chevron-left" size={30} color="#fff" />
      </TouchableOpacity>
      <View style={styles.titleOverlay} pointerEvents="none">
        <Text style={styles.screenTitle}>Planos</Text>
      </View>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={{ height: spacer }} />
        <View onLayout={(e) => setCardsHeight(e.nativeEvent.layout.height)}>
          {plans.map((p) => (
            <View key={p.id} style={styles.card}>
              <Text style={styles.cardTitle}>{p.title}</Text>
              <View style={styles.cardSeparator} />
              <Text style={styles.cardDesc}>{p.desc}</Text>
              <Text style={styles.price}>{p.price}</Text>
              <View style={styles.priceSeparator} />
              <View style={styles.btnRow}>
                <TouchableOpacity style={[styles.btn, styles.btnWhite]} activeOpacity={0.85} onPress={() => {}}>
                  <Text style={[styles.btnText, styles.btnTextOrange]}>Assine Agora</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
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
  content: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    paddingTop: 56, // guarda espaço fixo para não sobrepor o título
  },
  backButton: {
    position: 'absolute',
    top: 80,
    left: 20,
    zIndex: 2,
  },
  titleOverlay: {
    position: 'absolute',
    top: 108, // logo abaixo do header fixo
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 2,
  },
  topMask: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 160, // cobre a área do header + título
    backgroundColor: '#1E1E1E',
    zIndex: 1,
  },
  screenTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  card: {
    backgroundColor: '#2A2A2A',
    borderRadius: 12,
    padding: 12,
    marginBottom: 20,
  },
  cardTitle: {
    color: '#F5F5F5',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6,
    textAlign: 'center',
  },
  cardDesc: {
    color: '#d0d0d0',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 10,
    textAlign: 'center',
    width: '65%',
    alignSelf: 'center',
  },
  price: {
    color: '#F5F5F5',
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 0,
  },
  priceSeparator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#FFFFFF',
    width: '40%',
    alignSelf: 'center',
    marginTop: 4,
    marginBottom: 24,
  },
  cardSeparator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#FFFFFF',
    width: '70%',
    alignSelf: 'center',
    marginTop: 2,
    marginBottom: 8,
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  btn: {
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    width: '60%',
  },
  btnWhite: {
    backgroundColor: '#FFFFFF',
  },
  btnOrange: {
    backgroundColor: '#E76F51',
  },
  btnText: {
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
    width: '100%',
  },
  btnTextDark: {
    color: '#111',
  },
  btnTextLight: {
    color: '#fff',
  },
  btnTextOrange: {
    color: '#E76F51',
  },
});
