import { Ionicons } from '@expo/vector-icons';
import Octicons from '@expo/vector-icons/Octicons';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Dimensions, Modal, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import SuccessModal from '../components/SuccessModal';

export default function PlansScreen({ onBackPress }: { onBackPress?: () => void } = {}) {
  const router = useRouter();
  const { height: SCREEN_HEIGHT } = Dimensions.get('window');
  const [cardsHeight, setCardsHeight] = useState(0);
  const [spacer, setSpacer] = useState(0);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showNotImplementedModal, setShowNotImplementedModal] = useState(false);
  const [showChefLoader, setShowChefLoader] = useState(false);
  const [chefExit, setChefExit] = useState(false);
  const chefTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Reserva fixa para que os cards nunca subam por baixo do título "Planos"
  const HEADER_GUARD = 56;
  const plans = useMemo(() => ([
    { id: 'plano1', title: 'Entrada', desc: 'Comece a ser visto e ative seu perfil no mercado', price: 'R$9,99', details: 'O plano Entrada oferece:\n\n• Perfil destacado na busca\n• Acesso a vagas exclusivas\n• Suporte básico\n• Estatísticas de visualização' },
    { id: 'plano2', title: 'Degustação', desc: 'Ganhe mais visibilidade e aumente suas chances', price: 'R$19,99', details: 'O plano Degustação inclui:\n\n• Tudo do plano Entrada\n• Destaque TOP 10 nas buscas\n• Badge de verificado\n• Suporte prioritário\n• Análises avançadas' },
    { id: 'plano3', title: 'Prato Principal', desc: 'Máximo destaque, você nas primeiras posições', price: 'R$29,99', details: 'O plano Prato Principal oferece:\n\n• Tudo do plano Degustação\n• Posição TOP 3 garantida\n• Badge Premium exclusivo\n• Suporte VIP 24/7\n• Acesso antecipado a vagas\n• Consultoria personalizada' },
  ]), []);

  useEffect(() => {
    // Posiciona os cards para baixo; deixa uma folga do fundo para "subir um pouco" o conjunto.
    // container tem paddingTop: 96; reservamos mais HEADER_GUARD no conteúdo para não sobrepor o título
    // content tem paddingBottom: 24.
    const topChrome = 96 + HEADER_GUARD;
    const bottomPadding = 24;
  const raiseOffset = 20; // sobe os cards (diminui o espaçador em 20px)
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
        onPress={() => onBackPress ? onBackPress() : router.replace('/(tabs)/home')}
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
              <Text style={styles.cardDesc}>{p.desc}</Text>
              <Text style={styles.price}>{p.price}</Text>
              <View style={styles.priceSeparator} />
              <View style={styles.btnRow}>
                <TouchableOpacity 
                  style={[styles.btn, styles.btnOutline]} 
                  activeOpacity={0.85} 
                  onPress={() => {
                    setSelectedPlan(p.id);
                    setShowModal(true);
                  }}
                >
                  <Text style={[styles.btnText, styles.btnTextWhite]}>Detalhes</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.btn, styles.btnWhite]} 
                  activeOpacity={0.85} 
                  onPress={() => {
                    setShowChefLoader(true);
                    setChefExit(false);
                    
                    chefTimerRef.current = setTimeout(() => {
                      setChefExit(true);
                    }, 1000);
                  }}
                >
                  <Text style={[styles.btnText, styles.btnTextDark]}>Assinar</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Modal de Detalhes */}
      <Modal
        visible={showModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              Plano {plans.find(p => p.id === selectedPlan)?.title}
            </Text>
            <View style={styles.modalSeparator} />
            <Text style={styles.modalNotAvailable}>Assinaturas não disponíveis</Text>
            <TouchableOpacity
              style={styles.modalCloseBtn}
              activeOpacity={0.85}
              onPress={() => setShowModal(false)}
            >
              <Text style={styles.modalCloseBtnText}>Fechar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal de Não Implementado */}
      <Modal
        visible={showNotImplementedModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowNotImplementedModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.notImplementedModal}>
            <View style={styles.errorIconContainer}>
              <Ionicons name="close-circle" size={60} color="#E74C3C" />
            </View>
            <Text style={styles.notImplementedText}>Assinaturas não disponíveis</Text>
          </View>
        </View>
      </Modal>

      {/* Loading Modal com Chef Loader */}
      {showChefLoader && (
        <SuccessModal
          visible={true}
          title=""
          message=""
          isLoading={true}
          loaderVariant="chefLoader"
          successLogoSource={require('../assets/images/Chef.png')}
          loaderShouldExit={chefExit}
          onClose={() => {}}
          onLoaderExitComplete={() => {
            if (chefTimerRef.current) {
              clearTimeout(chefTimerRef.current);
              chefTimerRef.current = null;
            }
            setShowChefLoader(false);
            setChefExit(false);
            setShowNotImplementedModal(true);
            
            // Modal desaparece automaticamente após 2 segundos
            setTimeout(() => {
              setShowNotImplementedModal(false);
            }, 2000);
          }}
        />
      )}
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
    padding: 20,
    marginBottom: 16,
  },
  cardTitle: {
    color: '#F5F5F5',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
    textAlign: 'center',
  },
  cardDesc: {
    color: '#d0d0d0',
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 8,
    textAlign: 'center',
    width: '65%',
    alignSelf: 'center',
  },
  price: {
    color: '#F5F5F5',
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 0,
  },
  priceSeparator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#FFFFFF',
    width: '40%',
    alignSelf: 'center',
    marginTop: 3,
    marginBottom: 16,
  },
  cardSeparator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#FFFFFF',
    width: '70%',
    alignSelf: 'center',
    marginTop: 2,
    marginBottom: 6,
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 4,
  },
  btn: {
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    flex: 1,
    maxWidth: '48%',
  },
  btnWhite: {
    backgroundColor: '#FFFFFF',
  },
  btnBlack: {
    backgroundColor: '#000000',
  },
  btnOutline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  btnOrange: {
    backgroundColor: '#E76F51',
  },
  btnText: {
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  btnTextDark: {
    color: '#111',
  },
  btnTextLight: {
    color: '#fff',
  },
  btnTextWhite: {
    color: '#fff',
  },
  btnTextOrange: {
    color: '#E76F51',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  modalContent: {
    backgroundColor: '#2A2A2A',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxHeight: '70%',
  },
  modalTitle: {
    color: '#F5F5F5',
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 8,
  },
  modalSeparator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#FFFFFF',
    width: '60%',
    alignSelf: 'center',
    marginBottom: 12,
  },
  modalNotAvailable: {
    color: '#888',
    fontSize: 14,
    fontWeight: '400',
    textAlign: 'center',
    marginBottom: 16,
  },
  modalScroll: {
    maxHeight: 300,
  },
  modalDetails: {
    color: '#d0d0d0',
    fontSize: 15,
    lineHeight: 24,
    marginBottom: 20,
  },
  modalCloseBtn: {
    backgroundColor: '#FFFFFF',
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    paddingHorizontal: 32,
    alignSelf: 'center',
  },
  modalCloseBtnText: {
    color: '#111',
    fontSize: 15,
    fontWeight: '700',
  },
  notImplementedModal: {
    backgroundColor: '#2A2A2A',
    borderRadius: 16,
    padding: 32,
    width: '85%',
    alignItems: 'center',
  },
  closeIconBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    padding: 4,
  },
  errorIconContainer: {
    marginBottom: 16,
  },
  notImplementedText: {
    color: '#F5F5F5',
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
});
