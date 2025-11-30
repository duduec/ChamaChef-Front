import { Ionicons } from '@expo/vector-icons';
import Octicons from '@expo/vector-icons/Octicons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  DeviceEventEmitter,
  Dimensions,
  Modal,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { api, apiBaseUrl } from '../services/api';

type InterestCategory = 'Interesses' | 'Andamento' | 'Concluídas';

type NegotiationUser = {
  id?: string | number | null;
  name?: string | null;
  establishmentName?: string | null;
  profilePicture?: string | null;
  city?: string | null;
  userType?: string | null;
};

type NegotiationItem = {
  id?: string | number | null;
  postId?: string | number | null;
  status?: string | null;
  contractStatus?: string | null;
  role?: string | null;
  interest?: string | null;
  caption?: string | null;
  postCaption?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  conversationId?: string | number | null;
  contractId?: string | number | null;
  reviewedByChef?: boolean | null;
  reviewedByPublisher?: boolean | null;
  chef?: NegotiationUser | null;
  publisher?: NegotiationUser | null;
  post?: {
    id?: string | number | null;
    caption?: string | null;
    role?: string | null;
    interest?: string | null;
  } | null;
  contract?: {
    id?: string | number | null;
    status?: string | null;
  } | null;
};

type NegotiationsResponse = {
  success?: boolean;
  negotiations?: NegotiationItem[];
};

type InterestCard = {
  negotiationId: string;
  postId: string;
  conversationId?: string | null;
  contractId?: string | null;
  contractStatus?: string | null;
  userId: string | number | null | undefined;
  userName: string;
  establishmentName?: string | null;
  userType?: string | null;
  city?: string | null;
  profilePicture?: string | null;
  caption?: string | null;
  timestamp: string;
  role?: string | null;
  interestTag?: string | null;
  status?: string | null;
  statusRaw?: string | null;
  viewerRole: 'chef' | 'publisher' | 'guest';
  hasReviewed: boolean;
  counterpartReviewed: boolean;
  canReview: boolean;
  category: InterestCategory;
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
    participants?: Array<{ id: string; name?: string | null; establishmentName?: string | null; userType?: string | null }>;
  };
};

const resolveDisplayName = (user?: { name?: string | null; establishmentName?: string | null; userType?: string | null }) => {
  const normalizedType = String(user?.userType || '').trim().toUpperCase();
  const est = (user?.establishmentName || '').trim();
  if (est && (!normalizedType || normalizedType === 'ESTABELECIMENTO' || normalizedType === 'ESTABLISHMENT')) {
    return est;
  }
  const fallback = (user?.name || '').trim();
  return fallback || est || 'Usuário';
};

export default function VagasScreen({ onBackPress }: { onBackPress?: () => void } = {}) {
  const router = useRouter();
  const { user }: any = useAuth();
  const [interests, setInterests] = useState<InterestCard[]>([]);
  const [avatarsByUser, setAvatarsByUser] = useState<Record<string, string>>({});
  const avatarFetchInFlight = useRef<Record<string, boolean>>({});
  const [avatarsByPost, setAvatarsByPost] = useState<Record<string, string>>({});
  const postFetchInFlight = useRef<Record<string, boolean>>({});
  const [loadingNegotiations, setLoadingNegotiations] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [negotiationsError, setNegotiationsError] = useState<string | null>(null);
  const [creatingConversationFor, setCreatingConversationFor] = useState<string | null>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewTarget, setReviewTarget] = useState<InterestCard | null>(null);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<string | null>(null);
  const [rating, setRating] = useState<number>(0);
  const submitAnim = useRef(new Animated.Value(0)).current;
  const [showSubmit, setShowSubmit] = useState(false);
  const canSubmit = !!(selectedPayment && rating > 0);

  const normalizeAvatarUrl = useCallback((raw?: string | null) => {
    if (!raw) return null;
    const s = String(raw).trim();
    if (!s) return null;
    return s.startsWith('http') ? s : `${apiBaseUrl}${s[0] === '/' ? '' : '/'}${s}`;
  }, []);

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
    setReviewTarget(null);
    setSubmittingReview(false);
    setReviewSubmitted(false);
  };
  const PAYMENT_OPTIONS = [
    { key: 'pix', label: 'Pix' },
    { key: 'cartao', label: 'Cartão' },
    { key: 'dinheiro', label: 'Dinheiro' },
    { key: 'outro', label: 'Outro' },
  ] as const;

  const TOP_TAGS = ['Interesses', 'Andamento', 'Concluídas'] as const;
  const DEFAULT_TAG = 'Interesses';
  const ALL_TAGS = [...TOP_TAGS];

  const [activeTag, setActiveTag] = useState<InterestCategory>(DEFAULT_TAG);
  const tagAnimsRef = useRef<Record<string, Animated.Value>>(
    Object.fromEntries(ALL_TAGS.map((t) => [t, new Animated.Value(t === DEFAULT_TAG ? 1 : 0)])) as Record<string, Animated.Value>
  );

  // Garante que após renomear 'Em andamento' -> 'Andamento' o ref tenha a chave nova
  useEffect(() => {
    TOP_TAGS.forEach((t) => {
      if (!tagAnimsRef.current[t]) {
        tagAnimsRef.current[t] = new Animated.Value(t === activeTag ? 1 : 0);
      }
    });
    // Migração de valor antigo em estado ativo (hot reload pode manter string antiga)
    // @ts-ignore
    if (activeTag === 'Em andamento') {
      // @ts-ignore
      setActiveTag('Andamento');
    }
  }, [activeTag]);

  // Animações para os círculos (radios) do método selecionado
  const optionAnimsRef = useRef<Record<string, Animated.Value>>(
    Object.fromEntries(PAYMENT_OPTIONS.map((o) => [o.key, new Animated.Value(0)])) as Record<string, Animated.Value>
  );

  // Animações para as estrelas
  const starAnimsRef = useRef<Record<number, Animated.Value>>(
    Object.fromEntries([1, 2, 3, 4, 5].map((i) => [i, new Animated.Value(1)])) as Record<number, Animated.Value>
  );

  const viewerId = user?.id != null ? String(user.id).trim() : null;
  const normalizedUserType = (user?.userType || '').toString().trim().toLowerCase();

  const deriveCategoryFromStatus = useCallback((status?: string | null): InterestCategory | null => {
    const normalized = (status || '').toString().trim().toUpperCase();
    if (!normalized) return 'Interesses';
    if (normalized.includes('CANCEL') || normalized === 'DECLINED' || normalized.includes('RECUS')) {
      return null;
    }
    if (
      normalized === 'INTERESSE' ||
      normalized === 'INTEREST' ||
      normalized === 'PENDING' ||
      normalized.includes('NOVO')
    ) {
      return 'Interesses';
    }
    if (
      normalized === 'ACCEPTED' ||
      normalized === 'EM_ANDAMENTO' ||
      normalized === 'EM ANDAMENTO' ||
      normalized === 'IN_PROGRESS' ||
      normalized.includes('PROGRESS') ||
      normalized.includes('ONGOING') ||
      normalized.includes('ACCEPT') ||
      normalized.includes('ACEIT') ||
      normalized.includes('CONTRACT') ||
      normalized.includes('CONTRAT') ||
      normalized.includes('NEGOTI') ||
      normalized.includes('NEGOCI') ||
      normalized.includes('ANDAMENTO') ||
      normalized.includes('ATIVO') ||
      normalized.includes('ATIVA')
    ) {
      return 'Andamento';
    }
    if (
      normalized === 'CONCLUIDA' ||
      normalized === 'CONCLUIDO' ||
      normalized === 'COMPLETED' ||
      normalized === 'COMPLETED' ||
      normalized.includes('CONCL') ||
      normalized.includes('FINALIZ')
    ) {
      return 'Concluídas';
    }
    return 'Interesses';
  }, []);

  const mapNegotiationToCard = useCallback(
    (negotiation: NegotiationItem): InterestCard | null => {
      const normalizeId = (value?: string | number | null) => {
        if (value === undefined || value === null) return null;
        try {
          const s = String(value).trim();
          return s.length > 0 ? s : null;
        } catch {
          return null;
        }
      };

      const normalizeStatusValue = (value?: string | null) => {
        if (typeof value !== 'string') return null;
        const trimmed = value.trim();
        return trimmed.length > 0 ? trimmed : null;
      };
      const statusFromNegotiation = normalizeStatusValue(negotiation.status);
      const statusFromContract = normalizeStatusValue(
        (negotiation as any)?.contractStatus ?? (negotiation as any)?.contract?.status
      );
      const mergedStatus = statusFromNegotiation ?? statusFromContract;
      const category =
        deriveCategoryFromStatus(mergedStatus ?? undefined) ??
        deriveCategoryFromStatus(statusFromContract ?? undefined);
      if (!category) {
        return null;
      }

      const negotiationId = normalizeId(negotiation.id) ?? normalizeId(negotiation.postId);
      const postId = normalizeId(negotiation.postId ?? negotiation.post?.id);
      if (!negotiationId || !postId) {
        return null;
      }

      const chef = negotiation.chef ?? null;
      const publisher = negotiation.publisher ?? null;
      const chefId = normalizeId(chef?.id);
      const publisherId = normalizeId(publisher?.id);

      const viewerIsChef = viewerId && chefId && viewerId === chefId;
      const viewerIsPublisher = viewerId && publisherId && viewerId === publisherId;
      const viewerRole: 'chef' | 'publisher' | 'guest' = viewerIsChef
        ? 'chef'
        : viewerIsPublisher
          ? 'publisher'
          : 'guest';
      const hasReviewed =
        viewerRole === 'chef'
          ? !!negotiation.reviewedByChef
          : viewerRole === 'publisher'
            ? !!negotiation.reviewedByPublisher
            : false;
      const counterpartReviewed =
        viewerRole === 'chef'
          ? !!negotiation.reviewedByPublisher
          : viewerRole === 'publisher'
            ? !!negotiation.reviewedByChef
            : !!(negotiation.reviewedByChef && negotiation.reviewedByPublisher);
      const canReview = category === 'Andamento' && !hasReviewed && viewerRole !== 'guest';

      // Escolha direta do alvo: se o viewer é chef -> publisher, se viewer é publisher -> chef
      // Caso não identifique por ID, cai na heurística pelo tipo do usuário
      const targetUser: NegotiationUser | null = viewerIsChef
        ? (publisher ?? null)
        : viewerIsPublisher
          ? (chef ?? null)
          : (normalizedUserType === 'chef'
              ? (publisher ?? chef ?? null)
              : (normalizedUserType === 'contratante' || normalizedUserType === 'estabelecimento'
                  ? (chef ?? publisher ?? null)
                  : (publisher ?? chef ?? null)));

      const targetUserId = normalizeId(targetUser?.id);
      const targetName = (targetUser?.name || 'Usuário');
      const targetUserType = targetUser?.userType ?? null;
      const targetEstablishmentName = (targetUser as any)?.establishmentName ?? null;
      const targetCity = targetUser?.city ?? null;
      // Escolha mais robusta da foto do alvo: tenta no usuário alvo, depois no post (publisher/user), e variações de nome de campo
      const rawCandidates: Array<string | null | undefined> = [
        (targetUser as any)?.profilePicture,
        (targetUser as any)?.profile_picture,
        (targetUser as any)?.avatar,
        (targetUser as any)?.avatarUrl,
        (negotiation as any)?.post?.publisher?.profilePicture,
        (negotiation as any)?.post?.publisher?.profile_picture,
        (negotiation as any)?.post?.publisher?.avatar,
        (negotiation as any)?.post?.publisher?.avatarUrl,
        (negotiation as any)?.post?.user?.profilePicture,
        (negotiation as any)?.post?.user?.profile_picture,
        (negotiation as any)?.post?.user?.avatar,
        (negotiation as any)?.post?.user?.avatarUrl,
      ];
      const targetPicture = rawCandidates.find((v) => typeof v === 'string' && v.trim().length > 0) ?? null;

      // Preferir SEMPRE o dono do post (quem você clicou no fogo)
      const postOwner: any = (negotiation as any)?.post?.publisher ?? (negotiation as any)?.post?.user ?? null;
      const postOwnerId = normalizeId(postOwner?.id);
      const postOwnerName = (postOwner?.name || null);
      const postOwnerType = (postOwner?.userType || null);
      const postOwnerEstablishmentName = (postOwner as any)?.establishmentName ?? null;
      const postOwnerPicCandidates: Array<string | null | undefined> = [
        postOwner?.profilePicture,
        postOwner?.profile_picture,
        postOwner?.avatar,
        postOwner?.avatarUrl,
      ];
      const postOwnerPicture = postOwnerPicCandidates.find((v) => typeof v === 'string' && v.trim().length > 0) ?? null;

      if (__DEV__) {
        try {
          // Log concentrado para rastrear de onde vem a foto
          const candidateList = rawCandidates.filter((v) => typeof v === 'string' && (v as string).trim().length > 0);
          // debug removido
        } catch {}
      }
      const timestamp = negotiation.updatedAt ?? negotiation.createdAt ?? new Date().toISOString();
      const resolvedDisplayName = resolveDisplayName({
        name: postOwnerName ?? targetName,
        establishmentName: postOwnerEstablishmentName ?? targetEstablishmentName ?? undefined,
        userType: postOwnerType ?? targetUserType ?? undefined,
      });

      return {
        negotiationId,
        postId,
        conversationId: negotiation.conversationId ? String(negotiation.conversationId) : null,
        contractId: negotiation.contractId ? String(negotiation.contractId) : null,
        contractStatus: statusFromContract,
        userId: postOwnerId ?? targetUserId,
        userName: resolvedDisplayName,
        establishmentName: postOwnerEstablishmentName ?? targetEstablishmentName ?? null,
        userType: postOwnerType ?? targetUserType,
        city: targetCity,
        profilePicture: postOwnerPicture ?? targetPicture,
        caption: negotiation.postCaption ?? negotiation.caption ?? negotiation.post?.caption ?? null,
        timestamp,
        role: negotiation.role ?? negotiation.post?.role ?? null,
        interestTag: negotiation.interest ?? negotiation.post?.interest ?? null,
        status: mergedStatus ?? statusFromNegotiation ?? statusFromContract,
        statusRaw: mergedStatus ?? statusFromNegotiation ?? statusFromContract,
        viewerRole,
        hasReviewed,
        counterpartReviewed,
        canReview,
        category,
      };
    },
    [deriveCategoryFromStatus, normalizedUserType, viewerId]
  );

  const fetchNegotiations = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!options?.silent) {
        setLoadingNegotiations(true);
        setNegotiationsError(null);
      }
      try {
        const { data } = await api.get<NegotiationsResponse>('/negotiations');
        const rawList = Array.isArray(data?.negotiations) ? data.negotiations : [];
        const mapped = rawList
          .map((negotiation) => mapNegotiationToCard(negotiation))
          .filter((card): card is InterestCard => !!card);
        setInterests(mapped);
        setNegotiationsError(null);
      } catch (error) {
        if (!options?.silent) {
          setNegotiationsError('Não foi possível carregar as negociações agora.');
        }
      } finally {
        if (!options?.silent) {
          setLoadingNegotiations(false);
        }
        setRefreshing(false);
      }
    },
    [mapNegotiationToCard]
  );

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    fetchNegotiations({ silent: true });
  }, [fetchNegotiations]);

  const handleSubmitReview = useCallback(async () => {
    if (!reviewTarget || !selectedPayment || rating <= 0) {
      return;
    }
    setSubmittingReview(true);
    try {
      const paymentLabel = PAYMENT_OPTIONS.find((opt) => opt.key === selectedPayment)?.label;
      const comment = paymentLabel ? `Pagamento: ${paymentLabel}` : undefined;
      await api.post(`/negotiations/${reviewTarget.negotiationId}/reviews`, {
        rating,
        ...(comment ? { comment } : {}),
      });
      setReviewSubmitted(true);
      DeviceEventEmitter.emit('negotiations:reload');
      fetchNegotiations({ silent: true });
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível enviar a avaliação. Tente novamente.');
    } finally {
      setSubmittingReview(false);
    }
  }, [fetchNegotiations, rating, reviewTarget, selectedPayment]);

  const handleOpenChat = useCallback(
    async (interest: InterestCard) => {
      if (!interest?.userId) {
        Alert.alert('Chat indisponível', 'Não foi possível identificar o usuário desta vaga.');
        return;
      }

      setCreatingConversationFor(interest.negotiationId);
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
        const targetName = resolveDisplayName({
          name: otherParticipant?.name || interest.userName,
          establishmentName: (otherParticipant as any)?.establishmentName ?? interest.establishmentName ?? undefined,
          userType: (otherParticipant as any)?.userType ?? undefined,
        });

        router.push({
          pathname: '/chat/[id]',
          params: {
            id: conversationId,
            name: targetName,
            establishmentName: (otherParticipant as any)?.establishmentName ?? interest.establishmentName ?? undefined,
            fromVagas: '1',
            context: encodeURIComponent(
              JSON.stringify({
                negotiationId: interest.negotiationId ?? null,
                postId: interest.postId ?? null,
                role: interest.role ?? null,
                interest: interest.interestTag ?? null,
                postCaption: interest.caption ?? null,
              })
            ),
          },
        });
      } catch (error) {
        Alert.alert('Erro', 'Não foi possível abrir o chat. Tente novamente em instantes.');
      } finally {
        setCreatingConversationFor(null);
      }
    },
    [router, user?.id]
  );

  const handleOpenReviewModal = useCallback((interest: InterestCard) => {
    if (interest.category !== 'Andamento') {
      Alert.alert('Ação indisponível', 'A avaliação só fica disponível durante a negociação.');
      return;
    }
    if (!interest.canReview) {
      Alert.alert('Avaliação enviada', 'Aguarde o outro lado concluir a avaliação.');
      return;
    }
    setReviewTarget(interest);
    setSelectedPayment(null);
    setRating(0);
    setShowReviewModal(true);
  }, []);

  const handleOpenProfile = useCallback((interest: InterestCard) => {
    const uid = interest?.userId != null ? String(interest.userId) : null;
    if (!uid || uid.trim().length === 0) {
      Alert.alert('Perfil indisponível', 'Não foi possível identificar o usuário desta vaga.');
      return;
    }
    const profilePicture =
      interest.profilePicture ||
      avatarsByUser[uid] ||
      (interest?.postId != null ? avatarsByPost[String(interest.postId)] : undefined) ||
      undefined;
    const displayName = resolveDisplayName({
      name: interest.userName,
      establishmentName: interest.establishmentName ?? undefined,
      userType: interest.userType ?? undefined,
    });
    router.push({
      pathname: '/user/[id]',
      params: {
        id: uid,
        name: displayName,
        establishmentName: interest.establishmentName ?? undefined,
        userType: interest.userType ?? undefined,
        city: interest.city ?? undefined,
        profilePicture: profilePicture ?? undefined,
      },
    });
  }, [avatarsByPost, avatarsByUser, router]);

  useEffect(() => {
    fetchNegotiations();
  }, [fetchNegotiations]);

  // Busca avatar do usuário alvo quando o card não trouxe foto
  useEffect(() => {
    interests.forEach((i) => {
      const uid = i?.userId != null ? String(i.userId) : null;
      if (!uid) return;
      const already = avatarsByUser[uid];
      if ((i.profilePicture && String(i.profilePicture).trim() !== '') || already) return;
      if (avatarFetchInFlight.current[uid]) return;
      avatarFetchInFlight.current[uid] = true;
      (async () => {
        try {
          const { data } = await api.get(`/users/${uid}`);
          const cands = [
            data?.profilePicture,
            data?.profile_picture,
            data?.avatar,
            data?.avatarUrl,
            data?.picture,
            data?.pictureUrl,
            data?.photo,
            data?.photoUrl,
            data?.image,
            data?.imageUrl,
          ];
          const raw = cands.find((v: any) => typeof v === 'string' && v.trim().length > 0) ?? null;
          const normalized = normalizeAvatarUrl(raw);
          if (__DEV__) {
            /* debug removido */
          }
          if (normalized) {
            setAvatarsByUser((prev) => ({ ...prev, [uid]: normalized }));
          }
        } catch (e) {
          if (__DEV__) {
            /* debug removido */
          }
        } finally {
          avatarFetchInFlight.current[uid] = false;
        }
      })();
    });
  }, [interests, avatarsByUser, normalizeAvatarUrl]);

  // Busca avatar via post quando nem o card nem o usuário possuem imagem
  useEffect(() => {
    interests.forEach((i) => {
      const uid = i?.userId != null ? String(i.userId) : null;
      const pid = i?.postId != null ? String(i.postId) : null;
      if (!pid) return;
      const hasUserAvatar = uid && avatarsByUser[uid];
      const hasPostAvatar = avatarsByPost[pid];
      if ((i.profilePicture && String(i.profilePicture).trim() !== '') || hasUserAvatar || hasPostAvatar) return;
      if (postFetchInFlight.current[pid]) return;
      postFetchInFlight.current[pid] = true;
      (async () => {
        try {
          const { data } = await api.get(`/posts/${pid}`);
          const post = data?.post ?? data?.data ?? data;
          const owner = post?.publisher ?? post?.user ?? post?.owner ?? null;
          const ownerId = owner?.id != null ? String(owner.id) : null;
          const picCands = [
            owner?.profilePicture,
            owner?.profile_picture,
            owner?.avatar,
            owner?.avatarUrl,
            post?.profilePicture,
            post?.profile_picture,
            post?.avatar,
            post?.avatarUrl,
          ];
          const raw = picCands.find((v: any) => typeof v === 'string' && v.trim().length > 0) ?? null;
          const normalized = normalizeAvatarUrl(raw);
          if (__DEV__) {
            /* debug removido */
          }
          if (normalized) {
            setAvatarsByPost((prev) => ({ ...prev, [pid]: normalized }));
            if (ownerId) {
              setAvatarsByUser((prev) => ({ ...prev, [ownerId]: normalized }));
            }
          }
        } catch (e) {
          if (__DEV__) {
            /* debug removido */
          }
        } finally {
          postFetchInFlight.current[pid] = false;
        }
      })();
    });
  }, [interests, avatarsByUser, avatarsByPost, normalizeAvatarUrl]);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('negotiations:reload', () => {
      fetchNegotiations({ silent: true });
    });
    return () => {
      sub.remove();
    };
  }, [fetchNegotiations]);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(
      'negotiations:contractAccepted',
      (
        payload?: {
          negotiationId?: string | number | null;
          statusLabel?: string | null;
          status?: string | null;
          contractId?: string | number | null;
        }
      ) => {
        const negotiationId =
          payload?.negotiationId !== undefined && payload?.negotiationId !== null
            ? String(payload.negotiationId)
            : null;
        if (!negotiationId) return;
        const normalizedStatus =
          (typeof payload?.statusLabel === 'string' && payload.statusLabel.trim().length > 0
            ? payload.statusLabel.trim()
            : null) ||
          (typeof payload?.status === 'string' && payload.status.trim().length > 0
            ? payload.status.trim()
            : null) ||
          'EM_ANDAMENTO';
        const contractId =
          payload?.contractId !== undefined && payload?.contractId !== null
            ? String(payload.contractId)
            : null;
        setInterests((prev) => {
          let changed = false;
          const updated = prev.map((card) => {
            if (card.negotiationId !== negotiationId) {
              return card;
            }
            changed = true;
            const nextCategory: InterestCategory = 'Andamento';
            const nextCanReview = nextCategory === 'Andamento' && !card.hasReviewed && card.viewerRole !== 'guest';
            return {
              ...card,
              category: nextCategory,
              status: normalizedStatus,
              statusRaw: normalizedStatus,
              contractId: contractId ?? card.contractId,
              canReview: nextCanReview,
            };
          });
          return changed ? updated : prev;
        });
      }
    );
    return () => {
      sub.remove();
    };
  }, []);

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

  const animateToTag = (nextTag: InterestCategory) => {
    ALL_TAGS.forEach((t) => {
      Animated.timing(tagAnimsRef.current[t], {
        toValue: t === nextTag ? 1 : 0,
        duration: 180,
        useNativeDriver: true,
      }).start();
    });
  };

  const selectTag = (tag: InterestCategory) => {
    if (activeTag !== tag) {
      setActiveTag(tag);
      animateToTag(tag);
    }
  };

  const filteredInterests = interests.filter((card) => card.category === activeTag);
  const showLoadingPlaceholder = loadingNegotiations && filteredInterests.length === 0 && !refreshing;
  const showErrorPlaceholder = !!negotiationsError && filteredInterests.length === 0 && !loadingNegotiations;
  const emptyStateMessage =
    activeTag === 'Interesses'
      ? 'Nenhum interesse registrado ainda'
      : activeTag === 'Andamento'
        ? 'Nenhuma negociação em andamento'
        : 'Nenhuma negociação concluída ainda';

  const formatCargo = (cargo?: string | null) => {
    if (!cargo) return 'não informado';
    const trimmed = cargo.trim();
    if (!trimmed) return 'não informado';
    return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
  };

  return (
    <SafeAreaView style={styles.container}>
  <View style={styles.topMask} pointerEvents="none" />

      {/* Header fixo com título e tags */}
      <View style={styles.headerOverlay}>
        <View style={styles.headerTitleRow}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => onBackPress ? onBackPress() : router.replace('/(tabs)/home')}
            accessibilityRole="button"
            accessibilityLabel="Voltar para a Home"
          >
            <Octicons name="x" size={30} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.screenTitle}>Vagas</Text>
          <View style={styles.backButtonPlaceholder} />
        </View>
        <View style={styles.tagsRow}>
          {TOP_TAGS.map((tag) => {
            const active = activeTag === tag;
            // Cria anim se estiver faltando (ex: após renomeação hot reload)
            let anim = tagAnimsRef.current[tag];
            if (!anim) {
              anim = tagAnimsRef.current[tag] = new Animated.Value(active ? 1 : 0);
            }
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

  <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#FFFFFF"
            colors={['#FFFFFF']}
          />
        }
      >
        {/* Cards de interesse */}
        {filteredInterests.length > 0 ? (
          filteredInterests.map((interest, index) => {
            const showReviewButton = interest.category === 'Andamento' && interest.viewerRole !== 'guest';
            const reviewButtonDisabled = !interest.canReview;
            return (
            <View key={`${interest.negotiationId}-${index}`} style={styles.interestCard}>
              <View style={styles.cardHeader}>
                {/* Avatar removido conforme solicitado */}
                <View style={styles.cardInfo}>
                  <Text style={styles.cardName}>{interest.userName}</Text>
                  <Text style={styles.cardDate}>{formatRelativeDate(interest.timestamp)}</Text>
                  <Text style={styles.cardType}>cargo: {formatCargo(interest.role)}</Text>
                </View>

                <View style={styles.cardActionsInline}>
                  <View style={{ position: 'relative', flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    {interest.category === 'Concluídas' && (
                      <View style={[styles.actionButton, { opacity: 0.4 }]}
                        pointerEvents="none"
                      >
                        <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
                      </View>
                    )}
                    {showReviewButton && (
                      <TouchableOpacity 
                        style={[styles.actionButton, reviewButtonDisabled && { opacity: 0.6 }]}
                        onPress={() => handleOpenReviewModal(interest)}
                        disabled={reviewButtonDisabled}
                      >
                        <Ionicons name="remove-circle" size={20} color="#FFC107" />
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity style={styles.actionButton} onPress={() => handleOpenProfile(interest)}>
                      <Ionicons name="person-outline" size={20} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                  <TouchableOpacity
                    style={[styles.actionButton, creatingConversationFor === interest.negotiationId && { opacity: 0.6 }]}
                    disabled={creatingConversationFor === interest.negotiationId}
                    onPress={() => handleOpenChat(interest)}
                  >
                    {creatingConversationFor === interest.negotiationId ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Ionicons name="chatbubble-outline" size={20} color="#FFFFFF" />
                    )}
                  </TouchableOpacity>
                </View>
              </View>
              {/* ações movidas para o cabeçalho */}
            </View>
          );
        })
        ) : (
          <View style={styles.placeholder}>
            {showLoadingPlaceholder ? (
              <>
                <ActivityIndicator size="small" color="#FFFFFF" />
                <Text style={[styles.placeholderText, { marginTop: 12 }]}>Carregando vagas...</Text>
              </>
            ) : showErrorPlaceholder ? (
              <Text style={styles.placeholderText}>{negotiationsError}</Text>
            ) : (
              <Text style={styles.placeholderText}>{emptyStateMessage}</Text>
            )}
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
          <View style={styles.modalContent}>
            <View style={styles.modalHeaderBg} pointerEvents="none" />
            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={handleCloseModal}
            >
              <Octicons name="x" size={28} color="#fff" />
            </TouchableOpacity>
            <View style={styles.modalTitleRow}>
              <View style={{ width: 28 }} />
              <Text style={styles.modalTitle}>Avalie</Text>
              <View style={{ width: 28 }} />
            </View>

            <ScrollView style={styles.modalScroll} contentContainerStyle={styles.modalScrollContent} showsVerticalScrollIndicator={false}>
              <View style={styles.detailsCard}>
                <View style={styles.detailsBlock}>
                  <Text style={styles.detailLabel}>Parceiro</Text>
                  <Text style={styles.detailValue}>{reviewTarget?.userName || 'Não informado'}</Text>
                  <View style={styles.detailSeparator} />
                  <Text style={[styles.detailLabel, { marginTop: 12 }]}>Cargo oferecido</Text>
                  <Text style={styles.detailValue}>{formatCargo(reviewTarget?.role)}</Text>
                </View>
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
                    style={[styles.modalSubmitButton, ((!canSubmit && !reviewSubmitted) || submittingReview || reviewSubmitted) && { opacity: 0.7 }]}
                    onPress={handleSubmitReview}
                    disabled={!canSubmit || submittingReview || reviewSubmitted}
                    accessibilityRole="button"
                    accessibilityLabel={reviewSubmitted ? "Avaliação enviada" : "Concluir avaliação"}
                  >
                    {submittingReview ? (
                      <ActivityIndicator color="#000000" />
                    ) : reviewSubmitted ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
                        <Text style={styles.modalSubmitButtonText}>Avaliação enviada</Text>
                      </View>
                    ) : (
                      <Text style={styles.modalSubmitButtonText}>Concluir</Text>
                    )}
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
    paddingTop: 160, // reduzido para aproximar os cards das tags
  },
  backButton: {
    padding: 6,
  },
  backButtonPlaceholder: {
    width: 42,
  },
  headerOverlay: {
    position: 'absolute',
    top: 80,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 2,
    backgroundColor: '#1E1E1E',
    paddingBottom: 24,
    paddingHorizontal: 20,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  topMask: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 170, // ajustado para acompanhar a redução do paddingTop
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    color: '#AFAFAF',
    fontSize: 14,
    textAlign: 'center',
  },
  interestCard: {
    backgroundColor: '#2A2A2A',
    borderRadius: 12,
    padding: 20,
    paddingBottom: 6,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  cardActionsInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginLeft: -8,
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
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 999,
  },
  completeButtonDisabled: {
    opacity: 0.6,
  },
  completeButtonText: {
    color: '#000000',
    fontSize: 12,
    fontWeight: '600',
  },
  cardActions: {
    position: 'absolute',
    bottom: 36,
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
    top: 0,
    left: 20,
    padding: 0,
    zIndex: 12,
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginTop: 0,
    position: 'relative',
    zIndex: 11,
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    flex: 1,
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
    height: 60,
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
  detailsBlock: {
    marginTop: 0,
    alignItems: 'center',
  },
  detailLabel: {
    color: '#B0B0B0',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  detailValue: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '400',
    marginTop: 4,
    textAlign: 'center',
  },
  detailSeparator: {
    height: 1,
    backgroundColor: '#3A3A3A',
    marginTop: 12,
    alignSelf: 'stretch',
    width: '100%',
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
  completedBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: '#1E1E1E',
    borderRadius: 8,
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
