import { Ionicons } from '@expo/vector-icons';
import Octicons from '@expo/vector-icons/Octicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Animated, Dimensions, Image, Modal, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { api, apiBaseUrl } from '../services/api';

type InterestCard = {
  postId: string;
  userId: string | number | null | undefined;
  userName: string;
  userType?: string | null;
  city?: string | null;
  profilePicture?: string | null;
  caption?: string | null;
  timestamp: string;
};

function formatRelativeDate(isoDate: string) {
  const target = new Date(isoDate).getTime();
  const now = Date.now();
  const diff = Math.max(0, Math.floor((now - target) / 1000));
  if (diff < 60) return `${diff}s atrás`;
  const minutes = Math.floor(diff / 60);
  if (minutes < 60) return `${minutes}min atrás`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h atrás`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d atrás`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}m atrás`;
  const years = Math.floor(months / 12);
  return `${years}a atrás`;
}

type ConversationResponse = {
  success: boolean;
  conversation?: {
    id: string;
    participants?: Array<{ id: string; name?: string | null }>;
  };
};

export default function VagasScreen({ onBackPress }: { onBackPress?: () => void } = {}) {
  const router = useRouter();
  const { user }: any = useAuth();
  const [interests, setInterests] = useState<InterestCard[]>([]);
  const [creatingConversationFor, setCreatingConversationFor] = useState<string | null>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<string | null>(null);
  const [rating, setRating] = useState<number>(0);
  const submitAnim = useRef(new Animated.Value(0)).current;
  const [showSubmit, setShowSubmit] = useState(false);
  const canSubmit = !!(selectedPayment && rating > 0);

  useEffect(() => {
    if (canSubmit) {
      setShowSubmit(true);
      requestAnimationFrame(() => {
        Animated.timing(submitAnim, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }).start();
      });
    } else {
      Animated.timing(submitAnim, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) setShowSubmit(false);
      });
    }
  }, [canSubmit, submitAnim]);
  const handleCloseModal = () => {
    setSelectedPayment(null);
    setRating(0);
    setShowReviewModal(false);
  };
  const PAYMENT_OPTIONS = [
    { key: 'pix', label: 'Pix' },
    { key: 'cartao', label: 'Cartão' },
    { key: 'dinheiro', label: 'Dinheiro' },
    { key: 'outro', label: 'Outro' },
    { key: 'aindaNaoRecebi', label: 'Ainda não recebi pagamento' },
  ] as const;

  const TOP_TAGS = ['Concluídas', 'Interesses', 'Em andamento'] as const;
  const DEFAULT_TAG = 'Interesses';
  const ALL_TAGS = [...TOP_TAGS];

  const [activeTag, setActiveTag] = useState<string>(DEFAULT_TAG);
  const tagAnimsRef = useRef<Record<string, Animated.Value>>(
    Object.fromEntries(ALL_TAGS.map((t) => [t, new Animated.Value(t === DEFAULT_TAG ? 1 : 0)])) as Record<string, Animated.Value>
  );

  // Animações para os círculos (radios) do método selecionado
  const optionAnimsRef = useRef<Record<string, Animated.Value>>(
    Object.fromEntries(PAYMENT_OPTIONS.map((o) => [o.key, new Animated.Value(0)])) as Record<string, Animated.Value>
  );

  // Animações para as estrelas
  const starAnimsRef = useRef<Record<number, Animated.Value>>(
    Object.fromEntries([1, 2, 3, 4, 5].map((i) => [i, new Animated.Value(1)])) as Record<number, Animated.Value>
  );

  // Carregar interesses do AsyncStorage
  const loadInterests = useCallback(async () => {
    try {
      const stored = await AsyncStorage.getItem('vagasInterests');
      if (stored) {
        setInterests(JSON.parse(stored));
      }
    } catch (error) {
      // Erro silencioso
    }
  }, []);

  const handleOpenChat = useCallback(
    async (interest: InterestCard) => {
      if (!interest?.userId) {
        Alert.alert('Chat indisponível', 'Não foi possível identificar o usuário desta vaga.');
        return;
      }

      setCreatingConversationFor(interest.postId);
      try {
        const { data } = await api.post<ConversationResponse>('/conversations', {
          participantId: interest.userId,
        });

        const conversationId = data?.conversation?.id;
        if (!conversationId) {
          throw new Error('Resposta inválida');
        }

        const viewerId = user?.id != null ? String(user.id) : undefined;
        const participants = data.conversation?.participants ?? [];
        const otherParticipant =
          participants.find((p) => (viewerId ? String(p.id) !== viewerId : true)) ?? participants[0];
        const targetName = otherParticipant?.name || interest.userName || 'Conversa';

        router.push({
          pathname: '/chat/[id]',
          params: { id: conversationId, name: targetName },
        });
      } catch (error) {
        Alert.alert('Erro', 'Não foi possível abrir o chat. Tente novamente em instantes.');
      } finally {
        setCreatingConversationFor(null);
      }
    },
    [router, user?.id]
  );

  useEffect(() => {
    loadInterests();
  }, [loadInterests]);

  // Atualiza animação quando troca a seleção
  useEffect(() => {
    PAYMENT_OPTIONS.forEach(({ key }) => {
      Animated.timing(optionAnimsRef.current[key], {
        toValue: selectedPayment === key ? 1 : 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    });
  }, [selectedPayment]);

  // Atualiza animação das estrelas quando troca rating
  useEffect(() => {
    [1, 2, 3, 4, 5].forEach((i) => {
      Animated.sequence([
        Animated.timing(starAnimsRef.current[i], {
          toValue: rating >= i ? 1.2 : 1,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(starAnimsRef.current[i], {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start();
    });
  }, [rating]);

  // Largura fixa para todas as tags (3 por linha), considerando padding horizontal e espaçamento entre elas
  const { width: SCREEN_WIDTH } = Dimensions.get('window');
  const H_PADDING = 16;
  const GAP = 8; // definido no styles.tagsRow
  const TAGS_PER_ROW = 3;
  const TAG_WIDTH = Math.floor((SCREEN_WIDTH - (H_PADDING * 2) - (GAP * (TAGS_PER_ROW - 1))) / TAGS_PER_ROW);

  const animateToTag = (nextTag: string) => {
    ALL_TAGS.forEach((t) => {
      Animated.timing(tagAnimsRef.current[t], {
        toValue: t === nextTag ? 1 : 0,
        duration: 180,
        useNativeDriver: true,
      }).start();
    });
  };

  const selectTag = (tag: string) => {
    if (activeTag !== tag) {
      setActiveTag(tag);
      animateToTag(tag);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
  <View style={styles.topMask} pointerEvents="none" />

      {/* Botão de voltar igual ao da tela de planos */}
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => onBackPress ? onBackPress() : router.replace('/(tabs)/home')}
        accessibilityRole="button"
        accessibilityLabel="Voltar para a Home"
      >
        <Octicons name="x" size={30} color="#fff" />
      </TouchableOpacity>

      {/* Header fixo com título e tags */}
      <View style={styles.headerOverlay}>
        <Text style={styles.screenTitle}>Vagas</Text>
        <View style={styles.tagsRow}>
          {TOP_TAGS.map((tag) => {
            const active = activeTag === tag;
            const anim = tagAnimsRef.current[tag];
            const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] });
            const glowOpacity = anim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.12] });
            return (
              <Animated.View key={tag} style={{ transform: [{ scale }] }}>
                <Pressable
                  onPress={() => selectTag(tag)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={[styles.tag, { width: TAG_WIDTH }, active && styles.tagActive]}
                >
                  <Animated.View pointerEvents="none" style={[styles.tagGlow, { opacity: glowOpacity }]} />
                  <Text numberOfLines={1} style={[styles.tagText, active && styles.tagTextActive]}>{tag.toLowerCase()}</Text>
                </Pressable>
              </Animated.View>
            );
          })}
        </View>
      </View>

  <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Cards de interesse */}
        {activeTag === 'Interesses' && interests.length > 0 ? (
          interests.map((interest, index) => (
            <View key={`${interest.postId}-${index}`} style={styles.interestCard}>
              <View style={styles.cardHeader}>
                {(() => {
                  const rawUserType = (interest as any)?.userType ?? (interest as any)?.user?.userType ?? (interest as any)?.user?.type ?? '';
                  const interestUserType = String(rawUserType || '').trim().toUpperCase();
                  const ownerId = String((interest as any)?.userId ?? (interest as any)?.user?.id ?? '').trim();
                  const ownerName = String((interest as any)?.userName ?? (interest as any)?.user?.name ?? '').trim();
                  const currentId = user?.id != null ? String(user.id).trim() : '';
                  const currentName = (user?.name || '').trim();
                  const currentType = (user?.userType || '').toString().trim().toUpperCase();

                  const isOwnById = ownerId !== '' && currentId !== '' && ownerId === currentId;
                  const isOwnByName = ownerName !== '' && currentName !== '' && ownerName.toLowerCase() === currentName.toLowerCase();
                  const isOwn = isOwnById || isOwnByName;

                  const isEstab = interestUserType === 'ESTABELECIMENTO' || (!interestUserType && isOwn && currentType === 'ESTABELECIMENTO');
                  const isContractor = interestUserType === 'CONTRATANTE' || (!interestUserType && isOwn && currentType === 'CONTRATANTE');

                  const rawPic = (interest as any)?.profilePicture as string | null | undefined;
                  const hasProfile = !!rawPic && rawPic.trim() !== '';
                  if (hasProfile) {
                    const uri = rawPic!.startsWith('http') ? rawPic! : `${apiBaseUrl}${rawPic}`;
                    return (
                      <Image
                        source={{ uri }}
                        style={[
                          styles.avatar,
                          isEstab && styles.estabAvatarAdjust,
                          isContractor && styles.contractorAvatarAdjust,
                        ]}
                        resizeMode="cover"
                      />
                    );
                  }
                  return (
                    <Image
                      source={isEstab ? require('../assets/images/3DESTABELECIMENTO.png') : (isContractor ? require('../assets/images/3DMAO.png') : require('../assets/images/3DCCHEF.png'))}
                      style={[
                        styles.avatar,
                        isEstab && styles.estabAvatarAdjust,
                        isContractor && styles.contractorAvatarAdjust,
                      ]}
                      resizeMode="cover"
                    />
                  );
                })()}
                <View style={styles.cardInfo}>
                  <Text style={styles.cardName}>{interest.userName}</Text>
                  <Text style={styles.cardDate}>{formatRelativeDate(interest.timestamp)}</Text>
                  <Text style={styles.cardType}>cargo: ???</Text>
                </View>
              </View>
              <View style={styles.statusTag}>
                <Text style={styles.statusTagText}>Interesses</Text>
              </View>
              <TouchableOpacity style={styles.completeButton} onPress={() => setShowReviewModal(true)}>
                <Text style={styles.completeButtonText}>concluir</Text>
              </TouchableOpacity>
              <View style={styles.cardActions}>
                <TouchableOpacity style={styles.actionButton}>
                  <Ionicons name="person-outline" size={20} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionButton, creatingConversationFor === interest.postId && { opacity: 0.6 }]}
                  disabled={creatingConversationFor === interest.postId}
                  onPress={() => handleOpenChat(interest)}
                >
                  {creatingConversationFor === interest.postId ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Ionicons name="chatbubble-outline" size={20} color="#FFFFFF" />
                  )}
                </TouchableOpacity>
              </View>
            </View>
          ))
        ) : activeTag === 'Interesses' && interests.length === 0 ? (
          <View style={styles.placeholder}>
            <Text style={styles.placeholderText}>Nenhum interesse registrado ainda</Text>
          </View>
        ) : (
          <View style={styles.placeholder}>
            <Text style={styles.placeholderText}>Em breve: cards de vagas</Text>
          </View>
        )}
      </ScrollView>

      {/* Modal de Avaliação */}
      <Modal
        visible={showReviewModal}
        animationType="slide"
        transparent={false}
        onRequestClose={handleCloseModal}
      >
        <SafeAreaView style={styles.modalContainer}>
          <TouchableOpacity
            style={styles.modalCloseButton}
            onPress={handleCloseModal}
          >
            <Octicons name="x" size={28} color="#fff" />
          </TouchableOpacity>
          <View style={styles.modalContent}>
            <View style={styles.modalHeaderBg} pointerEvents="none" />
            <Text style={styles.modalTitle}>Avalie para concluirmos o contrato</Text>

            <ScrollView style={styles.modalScroll} contentContainerStyle={styles.modalScrollContent} showsVerticalScrollIndicator={false}>
              <View style={styles.detailsCard}>
                <Text style={styles.detailsTitle}>Detalhes</Text>
                <Text style={styles.detailsText}>Chef:</Text>
                <Text style={styles.detailsText}>Cargo oferecido:</Text>
                <Text style={styles.detailsText}>Data de inicio de contrato:</Text>
              </View>

              <View style={styles.paymentCard}>
                <Text style={styles.paymentTitle}>Metodos de Pagamento</Text>
                {PAYMENT_OPTIONS.map(({ key, label }) => {
                  const anim = optionAnimsRef.current[key];
                  const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] });
                  return (
                    <TouchableOpacity
                      key={key}
                      style={styles.optionRow}
                      onPress={() => setSelectedPayment((prev) => (prev === key ? null : key))}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: selectedPayment === key }}
                    >
                      <Animated.View style={[styles.optionCircle, { transform: [{ scale }] }]}>
                        <Animated.View style={[styles.optionInnerDot, { transform: [{ scale: anim }], opacity: anim }]} />
                      </Animated.View>
                      <Text style={styles.optionText}>{label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.ratingCard}>
                <Text style={styles.ratingTitle}>Avaliar</Text>
                <View style={styles.ratingStars}>
                  {[1, 2, 3, 4, 5].map((i) => {
                    const starAnim = starAnimsRef.current[i];
                    return (
                      <Animated.View key={i} style={{ transform: [{ scale: starAnim }] }}>
                        <TouchableOpacity
                          style={styles.starButton}
                          onPress={() => setRating((prev) => (prev === i ? 0 : i))}
                          accessibilityRole="button"
                          accessibilityLabel={`${i} estrelas`}
                          accessibilityState={{ selected: rating >= i }}
                        >
                          <Ionicons name={rating >= i ? 'star' : 'star-outline'} size={28} color="#F2C94C" />
                        </TouchableOpacity>
                      </Animated.View>
                    );
                  })}
                </View>
              </View>

              {showSubmit && (
                <Animated.View
                  style={{
                    opacity: submitAnim,
                    transform: [
                      { translateY: submitAnim.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) },
                      { scale: submitAnim.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1] }) },
                    ],
                  }}
                >
                  <TouchableOpacity
                    style={styles.modalSubmitButton}
                    onPress={() => setShowReviewModal(false)}
                    accessibilityRole="button"
                    accessibilityLabel="Concluir avaliação"
                  >
                    <Text style={styles.modalSubmitButtonText}>Concluir</Text>
                  </TouchableOpacity>
                </Animated.View>
              )}
            </ScrollView>
          </View>
        </SafeAreaView>
      </Modal>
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
    paddingTop: 200, // reserva espaço para título + tags fixas (duas linhas)
  },
  backButton: {
    position: 'absolute',
    top: 80,
    left: 20,
    zIndex: 2,
  },
  headerOverlay: {
    position: 'absolute',
    top: 108,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 2,
    backgroundColor: '#1E1E1E',
    paddingBottom: 8,
  },
  topMask: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 195, // cobre a área do header fixo até a tag "todas"
    backgroundColor: '#1E1E1E',
    zIndex: 1,
  },
  screenTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  tagsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 24,
    justifyContent: 'center',
    width: '100%',
  },
  singleTagRow: {
    marginTop: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tag: {
    borderWidth: 1,
    borderColor: '#2E2E2E',
    backgroundColor: '#262626',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    position: 'relative',
    overflow: 'hidden',
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagActive: {
    borderColor: '#E76F51',
    backgroundColor: '#33221D',
  },
  tagText: {
    color: '#B0B0B0',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    textTransform: 'capitalize',
    textAlign: 'center',
  },
  tagTextActive: {
    color: '#FFFFFF',
  },
  tagGlow: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: '#E76F51',
    borderRadius: 999,
  },
  placeholder: {
    marginTop: 24,
    paddingVertical: 40,
    borderRadius: 12,
    backgroundColor: '#2A2A2A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    color: '#AFAFAF',
    fontSize: 14,
  },
  interestCard: {
    backgroundColor: '#2A2A2A',
    borderRadius: 12,
    padding: 20,
    marginBottom: 12,
    minHeight: 140,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 12,
  },
  cardInfo: {
    flex: 1,
  },
  cardName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  cardDate: {
    color: '#808080',
    fontSize: 12,
    marginBottom: 6,
  },
  cardType: {
    color: '#B0B0B0',
    fontSize: 13,
    marginBottom: 2,
  },
  cardCity: {
    color: '#909090',
    fontSize: 12,
  },
  cardCaption: {
    color: '#D0D0D0',
    fontSize: 14,
    lineHeight: 20,
  },
  estabAvatarAdjust: {
    transform: [{ translateX: 2 }, { scale: 1.06 }],
  },
  contractorAvatarAdjust: {
    transform: [{ translateY: 2 }, { scale: 1.1 }],
  },
  completeButton: {
    position: 'absolute',
    top: 20,
    right: 20,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  completeButtonText: {
    color: '#000000',
    fontSize: 12,
    fontWeight: '600',
  },
  cardActions: {
    position: 'absolute',
    bottom: 13,
    right: 20,
    flexDirection: 'row',
    gap: 4,
  },
  actionButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#3A3A3A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusTag: {
    position: 'absolute',
    bottom: 16,
    left: 20,
    backgroundColor: '#E76F51',
    paddingHorizontal: 16,
    paddingVertical: 4,
    borderRadius: 999,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusTagText: {
    color: '#FFFFFF',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#1E1E1E',
    paddingTop: 200,
  },
  modalCloseButton: {
    position: 'absolute',
    top: 60,
    left: 20,
    zIndex: 10,
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 32,
    paddingHorizontal: 20,
    position: 'relative',
    zIndex: 11,
  },
  modalContent: {
    marginTop: 20,
    flex: 1,
  },
  modalHeaderBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 100,
    backgroundColor: '#1E1E1E',
    zIndex: 9,
  },
  modalScroll: {
    flex: 1,
    position: 'relative',
  },
  modalScrollContent: {
    paddingTop: 32,
    paddingBottom: 24,
  },
  detailsCard: {
    backgroundColor: '#2A2A2A',
    borderRadius: 12,
    padding: 20,
    marginHorizontal: 20,
    marginTop: 24,
  },
  detailsTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    textAlign: 'center',
  },
  detailsText: {
    color: '#B0B0B0',
    fontSize: 14,
    marginBottom: 8,
    fontWeight: '700',
  },
  paymentCard: {
    backgroundColor: '#2A2A2A',
    borderRadius: 12,
    padding: 20,
    marginHorizontal: 20,
    marginTop: 16,
  },
  paymentTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    textAlign: 'center',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  optionCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionCircleSelected: {
    backgroundColor: '#E76F51',
    borderColor: '#E76F51',
  },
  optionInnerDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#E76F51',
  },
  optionText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  ratingCard: {
    backgroundColor: '#2A2A2A',
    borderRadius: 12,
    padding: 20,
    marginHorizontal: 20,
    marginTop: 16,
  },
  ratingTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    textAlign: 'center',
  },
  ratingStars: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  starButton: {
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  modalSubmitButton: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    paddingHorizontal: 56,
    borderRadius: 999,
    alignSelf: 'center',
    marginTop: 40,
  },
  modalSubmitButtonText: {
    color: '#000000',
    fontSize: 16,
    fontWeight: '700',
  },
});
