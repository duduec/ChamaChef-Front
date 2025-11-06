import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Dimensions, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function PlansScreen() {
  const router = useRouter();
  const { height: SCREEN_HEIGHT } = Dimensions.get('window');
  const [cardsHeight, setCardsHeight] = useState(0);
  const [spacer, setSpacer] = useState(0);
  const plans = useMemo(() => {
    const descs = [
      'Acesso a recursos essenciais para começar hoje mesmo.',
      'Mais benefícios e suporte para acelerar seus resultados.',
      'Tudo incluído para quem quer performance máxima.',
      'Perfeito para testar e decidir com calma.',
      'Ideal para equipes em crescimento e demandas constantes.',
      'Para chefs exigentes: prioridade e máxima flexibilidade.',
    ];
    const pick = () => descs[Math.floor(Math.random() * descs.length)];
    return [
      { id: 'plano1', title: 'plano1', desc: pick() },
      { id: 'plano2', title: 'plano2', desc: pick() },
      { id: 'plano3', title: 'plano3', desc: pick() },
    ];
  }, []);

  useEffect(() => {
    // Posiciona os cards para baixo; deixa uma folga do fundo para "subir um pouco" o conjunto.
    // container tem paddingTop: 96 e content tem paddingBottom: 24.
    const topChrome = 96;
    const bottomPadding = 24;
    const raiseOffset = 16; // sobe um pouco (reduz o espaçador em 16px)
    const available = SCREEN_HEIGHT - topChrome - bottomPadding;
    const s = Math.max(0, available - cardsHeight - raiseOffset);
    setSpacer(s);
  }, [SCREEN_HEIGHT, cardsHeight]);

  return (
    <SafeAreaView style={styles.container}>
      <TouchableOpacity
        onPress={() => router.replace('/(tabs)/home')}
        style={styles.closeButton}
        accessibilityRole="button"
        accessibilityLabel="Fechar e voltar para a Home"
      >
        <Text style={styles.closeButtonText}>×</Text>
      </TouchableOpacity>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={{ height: spacer }} />
        <View onLayout={(e) => setCardsHeight(e.nativeEvent.layout.height)}>
          {plans.map((p) => (
            <View key={p.id} style={styles.card}>
              <Text style={styles.cardTitle}>{p.title}</Text>
              <Text style={styles.cardDesc}>{p.desc}</Text>
              <View style={styles.btnRow}>
                <TouchableOpacity style={[styles.btn, styles.btnWhite]} activeOpacity={0.85} onPress={() => {}}>
                  <Text style={[styles.btnText, styles.btnTextDark]}>detalhes</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.btn, styles.btnOrange]} activeOpacity={0.85} onPress={() => {}}>
                  <Text style={[styles.btnText, styles.btnTextLight]}>assinar</Text>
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
  },
  closeButton: {
    position: 'absolute',
    top: 68,
    left: 24,
    zIndex: 10,
    backgroundColor: 'rgba(0,0,0,0.3)',
    width: 44,
    height: 44,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    color: '#fff',
    fontSize: 36,
    fontWeight: 'bold',
    lineHeight: 42,
  },
  card: {
    backgroundColor: '#2A2A2A',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  cardTitle: {
    color: '#F5F5F5',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
    textTransform: 'lowercase',
  },
  cardDesc: {
    color: '#d0d0d0',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  btn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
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
  },
  btnTextDark: {
    color: '#111',
  },
  btnTextLight: {
    color: '#fff',
  },
});
