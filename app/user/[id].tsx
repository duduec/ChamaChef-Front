import { Ionicons } from '@expo/vector-icons';
import Octicons from '@expo/vector-icons/Octicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Animated,
    Easing,
    Image,
    Keyboard,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemedRefreshControl } from '../../components/ThemedRefreshControl';
import { useAuth } from '../../contexts/AuthContext';
import { api, apiBaseUrl } from '../../services/api';
import {
    INTEREST_LABELS,
    normalizeInterestTagValue,
    normalizeRoleTagValue,
    parseInterestFromTags,
    parseRoleFromTags,
    ROLE_LABELS
} from '../../utils/tagUtils';

type RemoteProfile = {
  id: string | number;
  name?: string | null;
  bio?: string | null;
  city?: string | null;
  age?: number | null;
  userType?: string | null;
  establishmentName?: string | null;
  role?: string | null;
  interest?: string | null;
  profilePicture?: string | null;
  coverPicture?: string | null;
  specialties?: string[] | null;
  tags?: string[] | null;
  totalPosts?: number | null;
  followersCount?: number | null;
  followingCount?: number | null;
  stats?: {
    posts?: number;
    followers?: number;
    following?: number;
  } | null;
};

type UserPost = {
  id: string | number;
  caption?: string | null;
  imageUrl?: string | null;
  createdAt?: string | null;
};

type UserReview = {
  id: string;
  rating: number;
  comment?: string | null;
  createdAt?: string | null;
  reviewer?: {
    id?: string | number | null;
    name?: string | null;
    establishmentName?: string | null;
    userType?: string | null;
    profilePicture?: string | null;
  } | null;
};

type Status = 'idle' | 'loading' | 'success' | 'error';

const MIN_HEADER_HEIGHT = 180;
const POSTS_POLL_INTERVAL_MS = 10000; // 10s

const deriveRoleInterestFromSource = (source?: Partial<RemoteProfile> | null) => {
  // Verifica se role e interest são explicitamente definidos (inclusive como null/vazio)
  const rawRole = (source as any)?.role ?? (source as any)?.roleTag;
  const rawInterest = (source as any)?.interest ?? (source as any)?.interestTag;
  
  // Se role ou interest existem como propriedades (mesmo vazias), respeita isso
  const hasExplicitRole = source && ('role' in source || 'roleTag' in (source as any));
  const hasExplicitInterest = source && ('interest' in source || 'interestTag' in (source as any));
  
  let role = hasExplicitRole && (!rawRole || rawRole.trim() === '') 
    ? null 
    : normalizeRoleTagValue(rawRole) ?? null;
  let interest = hasExplicitInterest && (!rawInterest || rawInterest.trim() === '') 
    ? null 
    : normalizeInterestTagValue(rawInterest) ?? null;

  // Só tenta inferir de arrays se não houver valores explícitos definidos
  if (!hasExplicitRole || !hasExplicitInterest) {
    const considerTag = (raw?: string | null) => {
      if (!raw) return;
      if (!hasExplicitRole && !role) {
        const normalizedRole = normalizeRoleTagValue(raw);
        if (normalizedRole) role = normalizedRole;
      }
      if (!hasExplicitInterest && !interest) {
        const normalizedInterest = normalizeInterestTagValue(raw);
        // Só aceita interesse se for chave válida das INTEREST_LABELS
        if (normalizedInterest && INTEREST_LABELS[normalizedInterest]) {
          interest = normalizedInterest;
        }
      }
    };

    const iterateCollection = (collection?: unknown) => {
      if (!Array.isArray(collection)) return;
      collection.forEach((item) => considerTag(item as string));
    };

    iterateCollection((source as any)?.tags);
    iterateCollection((source as any)?.specialties);
  }

  return { role, interest };
};

const deriveRoleInterestFromPosts = (posts?: unknown) => {
  let role: string | null = null;
  let interest: string | null = null;
  if (!Array.isArray(posts)) return { role, interest };
  for (const post of posts as any[]) {
    if (role && interest) break;
    const tags = post?.tags;
    if (!role) role = parseRoleFromTags(tags) ?? null;
    if (!interest) interest = parseInterestFromTags(tags) ?? null;
  }
  return { role, interest };
};

const resolveProfileDisplayName = (profile?: { name?: string | null; establishmentName?: string | null; userType?: string | null }) => {
  const normalizedType = String(profile?.userType || '').toUpperCase();
  if ((normalizedType === 'ESTABELECIMENTO' || normalizedType === 'ESTABLISHMENT') && profile?.establishmentName?.trim()) {
    return profile.establishmentName.trim();
  }
  return (profile?.name || '').trim();
};

const ensureSingleValue = (value?: string | string[]) => {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
};

const resolveMediaUrl = (path?: string | null) => {
  if (!path) return undefined;
  return path.startsWith('http') ? path : `${apiBaseUrl}${path}`;
};

function sanitizeRecentComment(text?: string | null) {
  if (!text) return '';
  // Remove linhas do tipo "Pagamento: ..." (case-insensitive)
  const cleaned = String(text).replace(/^\s*Pagamento:\s*.*$/i, '').trim();
  return cleaned;
}

const resolveReviewerName = (reviewer?: { name?: string | null; establishmentName?: string | null; userType?: string | null }) => {
  return (
    resolveProfileDisplayName({
      name: reviewer?.name ?? null,
      establishmentName: reviewer?.establishmentName ?? null,
      userType: reviewer?.userType ?? null,
    }) || 'Usuário do ChamaChef'
  );
};

export default function PublicProfileScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{
    id?: string;
    name?: string;
    city?: string;
    profilePicture?: string;
    coverPicture?: string;
    userType?: string;
    role?: string;
    interest?: string;
  }>();
  const { token } = useAuth();
  const authHeaders = useMemo(
    () =>
      token
        ? {
            Authorization: `Bearer ${token}`,
          }
        : null,
    [token]
  );

  const userId = ensureSingleValue(params.id);
  const optimisticProfile = useMemo<RemoteProfile | null>(() => {
    if (!userId) return null;
    const seededProfile: RemoteProfile = {
      id: userId,
      name: ensureSingleValue(params.name),
      establishmentName: ensureSingleValue(params.establishmentName),
      city: ensureSingleValue(params.city),
      profilePicture: ensureSingleValue(params.profilePicture),
      userType: ensureSingleValue(params.userType),
      coverPicture: ensureSingleValue(params.coverPicture),
      role: ensureSingleValue(params.role),
      interest: ensureSingleValue(params.interest),
    };
    const hasExtraData =
      !!seededProfile.name ||
      !!seededProfile.city ||
      !!seededProfile.profilePicture ||
      !!seededProfile.userType ||
      !!seededProfile.role ||
      !!seededProfile.interest;
    return hasExtraData ? seededProfile : null;
  }, [params.city, params.interest, params.name, params.profilePicture, params.role, params.userType, userId]);

  const normalizedOptimisticProfile = useMemo<RemoteProfile | null>(() => {
    if (!optimisticProfile) return null;
    const derived = deriveRoleInterestFromSource(optimisticProfile);
    return {
      ...optimisticProfile,
      ...(derived.role ? { role: derived.role } : {}),
      ...(derived.interest ? { interest: derived.interest } : {}),
    };
  }, [optimisticProfile]);

  const [profile, setProfile] = useState<RemoteProfile | null>(normalizedOptimisticProfile);
  const [posts, setPosts] = useState<UserPost[]>([]);
  const [reviews, setReviews] = useState<UserReview[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewsError, setReviewsError] = useState<string | null>(null);
  const recentHighlightState = useMemo(() => {
    if (reviewsError) {
      return { type: 'message' as const, text: reviewsError };
    }
    if (reviews.length > 0) {
      return { type: 'review' as const, review: reviews[0] };
    }
    return {
      type: 'message' as const,
      text: reviewsLoading ? 'Carregando recentes...' : 'Ainda não há itens no cardápio.',
    };
  }, [reviews, reviewsError, reviewsLoading]);
  const recentModalState = useMemo(() => {
    if (reviewsError) {
      return { type: 'message' as const, text: reviewsError };
    }
    if (reviews.length === 0) {
      return {
        type: 'message' as const,
        text: reviewsLoading ? 'Carregando recentes...' : 'Sem recentes.',
      };
    }
    return { type: 'list' as const, list: reviews };
  }, [reviews, reviewsError, reviewsLoading]);
  const [status, setStatus] = useState<Status>(normalizedOptimisticProfile ? 'idle' : 'loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [recentModalVisible, setRecentModalVisible] = useState(false);
  const [chatText, setChatText] = useState('');
  const chatSendAnim = useRef(new Animated.Value(0)).current;
  const [sendingChat, setSendingChat] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const pollingInFlightRef = useRef(false);

  useEffect(() => {
    const showListener = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hideListener = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));

    return () => {
      showListener.remove();
      hideListener.remove();
    };
  }, []);

  const formatCityDisplay = (value?: string | null) => {
    if (!value) return '';
    const trimmed = String(value).trim();
    if (!trimmed) return '';
    return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
  };

  const fetchReviews = useCallback(
    async (mode: 'initial' | 'refresh' = 'initial') => {
      if (!userId) return;
      setReviewsLoading(true);
      setReviewsError(null);
      try {
        const config = authHeaders ? { headers: authHeaders } : undefined;
        const { data } = await api.get(`/users/${userId}/reviews`, config);
        const rawList =
          (Array.isArray(data?.reviews) && data.reviews) ||
          (Array.isArray(data?.data) && data.data) ||
          (Array.isArray(data) ? data : []);
        const normalized: UserReview[] = rawList.map((item: any, index: number) => ({
          id: String(item?.id ?? index),
          rating: Number(item?.rating ?? 0),
          comment: item?.comment ?? item?.text ?? null,
          createdAt: item?.createdAt ?? null,
          reviewer: item?.reviewer ?? item?.user ?? null,
        }));
        setReviews(normalized);
        setReviewsError(null);
      } catch (error) {
        setReviewsError('Não foi possível carregar as avaliações deste perfil.');
        if (mode === 'initial') {
          setReviews([]);
        }
      } finally {
        setReviewsLoading(false);
      }
    },
    [authHeaders, userId]
  );

  const fetchProfile = useCallback(
    async (mode: 'initial' | 'refresh' = 'initial') => {
      if (!userId) return;
      const isRefresh = mode === 'refresh';
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setStatus('loading');
      }
      setErrorMessage(null);

      try {
        const profileConfig = authHeaders ? { headers: authHeaders } : undefined;
        const postsConfig = authHeaders
          ? { headers: authHeaders, params: { limit: 12, userId } }
          : { params: { limit: 12, userId } };

        // Helper com retry leve para falhas transitórias de rede
        const getWithRetry = async <T = any>(path: string, config: any, retries = 2): Promise<import('axios').AxiosResponse<T>> => {
          let lastError: any = null;
          for (let attempt = 0; attempt <= retries; attempt++) {
            try {
              const r = await api.get<T>(path, config);
              return r;
            } catch (err: any) {
              lastError = err;
              const isNetworkError = !err?.response;
              if (isNetworkError && attempt < retries) {
                const backoff = 400 * (attempt + 1);
                await new Promise(res => setTimeout(res, backoff));
                continue;
              }
              break;
            }
          }
          throw lastError;
        };

        const [profileResponse, postsResponse] = await Promise.all([
          getWithRetry(`/users/${userId}`, profileConfig),
          getWithRetry(`/posts`, postsConfig),
        ] as const);
        

        const remoteProfile =
          profileResponse.data?.user ??
          profileResponse.data?.data ??
          profileResponse.data;

        const remotePosts =
          postsResponse.data?.results ??
          postsResponse.data?.posts ??
          postsResponse.data ??
          [];
        const normalizedUserId = String(userId);
        const filteredPosts = Array.isArray(remotePosts)
          ? remotePosts.filter((post: any) => {
              // Extrai ownerId de vários formatos possíveis
              let ownerId: any = null;
              const u = post?.user;
              if (u && typeof u === 'object') {
                ownerId = u.id ?? u._id ?? u.userId ?? u.uid ?? null;
              } else if (typeof u === 'string' || typeof u === 'number') {
                ownerId = u;
              }
              if (ownerId == null) {
                ownerId = post?.userId ?? post?.ownerId ?? post?.authorId ?? post?.createdBy ?? null;
              }
              return ownerId != null && String(ownerId) === normalizedUserId;
            })
          : [];

        const normalizedProfile: RemoteProfile = { ...(remoteProfile as RemoteProfile) };
        const derivedFromProfile = deriveRoleInterestFromSource(normalizedProfile);
        
        // Só busca nos posts se o perfil não tiver valores explícitos
        const hasExplicitRole = normalizedProfile && ('role' in normalizedProfile);
        const hasExplicitInterest = normalizedProfile && ('interest' in normalizedProfile);
        
        if (!hasExplicitRole || !hasExplicitInterest) {
          const derivedFromPosts = deriveRoleInterestFromPosts(remotePosts);
          if (!hasExplicitRole && derivedFromPosts.role) {
            normalizedProfile.role = derivedFromPosts.role;
          }
          if (!hasExplicitInterest && derivedFromPosts.interest) {
            normalizedProfile.interest = derivedFromPosts.interest;
          }
        }
        
        // Aplica os valores derivados do perfil (que já respeita valores explícitos vazios)
        if (derivedFromProfile.role !== undefined) normalizedProfile.role = derivedFromProfile.role;
        if (derivedFromProfile.interest !== undefined) normalizedProfile.interest = derivedFromProfile.interest;

        setProfile(normalizedProfile);
        setPosts(filteredPosts);
        fetchReviews(mode);
        setStatus('success');
      } catch (error: any) {
        // Erros silenciosos durante o fetch do perfil
        const friendlyMessage =
          error?.response?.data?.message ??
          error?.response?.data?.error ??
          'Não foi possível carregar este perfil. Tente novamente em instantes.';

        setErrorMessage(friendlyMessage);
        if (!isRefresh) {
          setStatus('error');
        }
      } finally {
        if (isRefresh) {
          setRefreshing(false);
        }
      }
    },
    [authHeaders, userId]
  );

  useEffect(() => {
    if (!userId) return;
    fetchProfile('initial');
  }, [fetchProfile, userId]);

  // Atualização silenciosa apenas dos posts (polling)
  const refreshPostsOnly = useCallback(async () => {
    if (!userId) return;
    try {
      const postsConfig = authHeaders
        ? { headers: authHeaders, params: { limit: 12, userId } }
        : { params: { limit: 12, userId } };

      const postsResponse = await api.get(`/posts`, postsConfig);
      const remotePosts =
        postsResponse.data?.results ??
        postsResponse.data?.posts ??
        postsResponse.data ??
        [];
      const normalizedUserId = String(userId);
      const filteredPosts = Array.isArray(remotePosts)
        ? remotePosts.filter((post: any) => {
            let ownerId: any = null;
            const u = post?.user;
            if (u && typeof u === 'object') {
              ownerId = u.id ?? u._id ?? u.userId ?? u.uid ?? null;
            } else if (typeof u === 'string' || typeof u === 'number') {
              ownerId = u;
            }
            if (ownerId == null) {
              ownerId = post?.userId ?? post?.ownerId ?? post?.authorId ?? post?.createdBy ?? null;
            }
            return ownerId != null && String(ownerId) === normalizedUserId;
          })
        : [];

      setPosts(filteredPosts);
    } catch (_err) {
      // silencioso no polling
    }
  }, [authHeaders, userId]);

  // Inicia/limpa o polling de posts
  useEffect(() => {
    if (!userId) return;
    let intervalId: ReturnType<typeof setInterval> | null = null;

    const tick = () => {
      if (pollingInFlightRef.current) return;
      pollingInFlightRef.current = true;
      refreshPostsOnly().finally(() => {
        pollingInFlightRef.current = false;
      });
    };

    intervalId = setInterval(tick, POSTS_POLL_INTERVAL_MS);
    // dispara uma verificação logo após montar
    tick();

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [refreshPostsOnly, userId]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/home');
    }
  };

  const handleRetry = () => {
    fetchProfile('initial');
  };

  const handleRefresh = () => {
    fetchProfile('refresh');
  };

  useEffect(() => {
    const toValue = chatText.trim().length > 0 ? 1 : 0;
    Animated.timing(chatSendAnim, {
      toValue,
      duration: 180,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [chatText, chatSendAnim]);
  const stats = useMemo(
    () => [
      {
        label: 'Publicações',
        value:
          profile?.stats?.posts ??
          profile?.totalPosts ??
          posts.length ??
          0,
      },
      {
        label: 'Seguidores',
        value: profile?.stats?.followers ?? profile?.followersCount ?? '—',
      },
      {
        label: 'Cidade',
        value: profile?.city ?? '—',
      },
    ],
    [posts.length, profile]
  );

  const renderPost = (post: UserPost) => (
    <View key={String(post.id)} style={styles.postCard}>
      {/* Cabeçalho igual feed: avatar, nome, data */}
      <View style={styles.postHeaderRow}>
        <View style={styles.postAvatar}>
          {profile?.profilePicture && profile.profilePicture.trim() !== '' ? (
            <Image
              source={{ uri: resolveMediaUrl(profile.profilePicture) }}
              style={[
                styles.postAvatarImage,
                (String(profile?.userType || '').toUpperCase() === 'ESTABELECIMENTO' || String(profile?.userType || '').toUpperCase() === 'ESTABLISHMENT') && styles.estabAvatarAdjust,
                (String(profile?.userType || '').toUpperCase() === 'CONTRATANTE' || String(profile?.userType || '').toUpperCase() === 'CONTRACTOR' || String(profile?.userType || '').toUpperCase() === 'HIRER') && styles.contractorAvatarAdjust,
              ]}
            />
          ) : (
            <View style={[styles.postAvatarImage, { backgroundColor: '#6A6A6A', alignItems: 'center', justifyContent: 'center' }]}>
              <Ionicons name="person" size={18} color="#E0E0E0" />
            </View>
          )}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.postName}>{resolveProfileDisplayName(profile) || 'Usuário ChamaChef'}</Text>
          {post.createdAt ? (
            <Text style={styles.postTime}>{formatFullDate(post.createdAt)}</Text>
          ) : null}
        </View>
      </View>

      {/* Legenda acima da imagem quando ambos existem */}
      {!!post.caption && !!post.imageUrl && (
        <Text style={[styles.postContent, { marginBottom: 12, marginTop: 0 }]}>
          {post.caption}
        </Text>
      )}

      {/* Legenda somente texto (sem imagem) */}
      {!!post.caption && !post.imageUrl && (
        <Text style={[styles.postContent, { marginBottom: 12, marginTop: 0 }]}>
          {post.caption}
        </Text>
      )}

      {/* Imagem (quando existir) */}
      {post.imageUrl ? (
        <Image
          source={{ uri: resolveMediaUrl(post.imageUrl) }}
          resizeMode="cover"
          style={[styles.postImage, { marginTop: 0, marginBottom: 0 }]}
        />
      ) : null}
    </View>
  );

  const handleSendProfileMessage = useCallback(async () => {
    const trimmed = chatText.trim();
    if (!trimmed || !userId || sendingChat) return;
    try {
      setSendingChat(true);
      // 1) garantir conversa
      const conversationId = await openOrCreateConversation(String(userId));
      // 2) enviar mensagem
      await api.post('/messages', { conversationId, content: trimmed });
      setChatText('');
      // 3) navegar para a conversa
      const targetName = resolveProfileDisplayName(profile) || 'Conversa';
      router.push({
        pathname: '/chat/[id]',
        params: {
          id: conversationId,
          name: targetName,
          establishmentName: profile?.establishmentName ?? undefined,
          userType: profile?.userType ?? undefined,
        },
      });
    } catch (e) {
      // fallback silencioso; poderia exibir um toast/alerta se preferir
    } finally {
      setSendingChat(false);
    }
  }, [chatText, profile?.name, router, sendingChat, userId]);

  if (!userId) {
    return (
      <SafeAreaView style={[styles.container, styles.centerContent]}>
        <Text style={styles.unavailableTitle}>Perfil inválido</Text>
        <Text style={styles.unavailableDescription}>
          Não encontramos as informações necessárias para exibir este perfil.
        </Text>
        <TouchableOpacity style={styles.primaryButton} onPress={() => router.replace('/(tabs)/home')}>
          <Text style={styles.primaryButtonText}>Voltar para o feed</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Botão de voltar fixo (ajustado pelo safe area) */}
      <TouchableOpacity style={[styles.backButton, { top: insets.top + 8 }]} onPress={handleBack} accessibilityRole="button">
        <Octicons name="chevron-left" size={30} color="#FFFFFF" />
      </TouchableOpacity>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          keyboardVisible && { paddingBottom: 400 }
        ]}
        refreshControl={
          <ThemedRefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
          />
        }
      >
        <View style={styles.coverContainer}>
          {profile?.coverPicture ? (
            <Image
              source={{ uri: resolveMediaUrl(profile.coverPicture) }}
              style={styles.coverImage}
            />
          ) : (
            <View style={styles.coverPlaceholder} />
          )}
          <View style={styles.avatarWrapper}>
            {profile?.profilePicture && profile.profilePicture.trim() !== '' ? (
              <Image
                source={{ uri: resolveMediaUrl(profile.profilePicture) }}
                style={styles.avatar}
              />
            ) : (
              <View style={[styles.avatar, { backgroundColor: '#6A6A6A', alignItems: 'center', justifyContent: 'center' }] }>
                <Ionicons name="person" size={28} color="#E0E0E0" />
              </View>
            )}
          </View>
        </View>

        <View style={styles.profileCard}>
          <Text style={styles.profileName}>{resolveProfileDisplayName(profile) || 'Usuário ChamaChef'}</Text>
          {(profile?.userType || profile?.age || profile?.city) && (
            <View style={styles.metaRow}>
              {profile?.userType ? (
                <>
                  <View style={styles.resultChip}>
                    <Text style={styles.resultChipText}>{formatUserType(profile.userType)}</Text>
                  </View>
                  <Text style={styles.metaSeparator}>•</Text>
                </>
              ) : null}
              {(profile?.userType?.toUpperCase() !== 'ESTABELECIMENTO' && profile?.age) && (
                <>
                  <Text style={styles.metaText}>{profile.age} anos</Text>
                  <Text style={styles.metaSeparator}>•</Text>
                </>
              )}
              {profile?.city ? <Text style={styles.metaText}>{formatCityDisplay(profile.city)}</Text> : null}
            </View>
          )}
          {profile?.bio ? <Text style={styles.profileBio}>{profile.bio}</Text> : null}
          {/* Linha acima das tags */}
          <View style={[styles.divider, { marginBottom: 8, marginTop: 4 }]} />
          {/* Tags (cargo + interesse) - não exibidas para estabelecimento ou contratante */}
          {(() => {
            const normalizedType = String(profile?.userType || '').toUpperCase();
            const isEstablishment = normalizedType === 'ESTABELECIMENTO' || normalizedType === 'ESTABLISHMENT';
            const isContractor = normalizedType === 'CONTRATANTE' || normalizedType === 'CONTRACTOR' || normalizedType === 'HIRER';
            if (isEstablishment || isContractor) return null;
            
            // Só mostra tags se o perfil tiver valores não vazios/null
            const rawRole = profile?.role;
            const rawInterest = profile?.interest;
            
            // Se ambos forem explicitamente null, undefined ou strings vazias, não mostra nada
            if ((!rawRole || rawRole.trim() === '') && (!rawInterest || rawInterest.trim() === '')) {
              return null;
            }
            
            const roleKey = rawRole && rawRole.trim() !== '' ? normalizeRoleTagValue(rawRole) : null;
            const interestKey = rawInterest && rawInterest.trim() !== '' ? normalizeInterestTagValue(rawInterest) : null;
            const roleLabel = roleKey && ROLE_LABELS[roleKey] ? ROLE_LABELS[roleKey] : null;
            const interestLabel = interestKey && INTEREST_LABELS[interestKey] ? INTEREST_LABELS[interestKey] : null;
            
            if (!roleLabel && !interestLabel) return null;
            
            return (
              <View style={[styles.visitorTagsRow, { marginTop: 4, marginBottom: 4 }]}>
                {roleLabel && (
                  <View style={[styles.visitorTag, styles.visitorTagRole]}>
                    <Text style={[styles.visitorTagText, styles.visitorTagRoleText]} numberOfLines={1}>{roleLabel}</Text>
                  </View>
                )}
                {interestLabel && (
                  <View style={[styles.visitorTag, styles.visitorTagInterest]}>
                    <Text style={[styles.visitorTagText, styles.visitorTagInterestText]} numberOfLines={1}>{interestLabel}</Text>
                  </View>
                )}
              </View>
            );
          })()}
        </View>

        {/* Card de Recentes */}
        <View style={styles.recentSection}>
          <Text style={styles.recentTitle}>Recentes</Text>
          {recentHighlightState.type === 'review' ? (
            <View style={styles.reviewCard}>
              <View style={[styles.reviewHeader, { flexDirection: 'column', alignItems: 'center' }]}>
                <View style={[styles.reviewInfo, { width: '100%', alignItems: 'center' }]}> 
                  <Text style={[styles.reviewName, { textAlign: 'center' }]}>
                    {resolveReviewerName(recentHighlightState.review.reviewer ?? undefined)}
                  </Text>
                  {recentHighlightState.review.createdAt ? (
                    <Text style={[styles.reviewTimestamp, { marginTop: 2, textAlign: 'center' }]}>
                      {formatRelativeDate(recentHighlightState.review.createdAt)}
                    </Text>
                  ) : null}
                  <View style={[styles.reviewRating, { marginTop: 6 }]}>
                    {[1, 2, 3, 4, 5].map((i) => (
                      <Ionicons
                        key={i}
                        name={i <= (recentHighlightState.review.rating ?? 0) ? 'star' : 'star-outline'}
                        size={16}
                        color="#F2C94C"
                        style={styles.reviewStar}
                      />
                    ))}
                  </View>
                </View>
              </View>
              {(() => {
                const sanitized = sanitizeRecentComment(recentHighlightState.review.comment);
                return sanitized ? (
                  <Text style={styles.reviewComment}>{sanitized}</Text>
                ) : null;
              })()}
            </View>
          ) : (
            <View style={styles.recentCenterOverlay} pointerEvents="none">
              <Text style={styles.recentEmptyText}>{recentHighlightState.text}</Text>
            </View>
          )}
          <View style={styles.recentBody}>
            <TouchableOpacity
              style={styles.recentMoreButton}
              onPress={() => setRecentModalVisible(true)}
              accessibilityRole="button"
              accessibilityLabel="Ver recentes"
              hitSlop={{ top: 6, bottom: 6, left: 8, right: 8 }}
            >
              <Ionicons name="ellipsis-horizontal" size={22} color="rgba(245,245,245,0.7)" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Card de Mensagem */}
        <View style={styles.chatBar}>
          <Ionicons
            name="chatbubble-outline"
            size={20}
            color="rgba(245,245,245,0.7)"
            style={styles.chatIcon}
          />
          <TextInput
            style={styles.chatInput}
            value={chatText}
            onChangeText={setChatText}
            placeholder="Envie uma mensagem..."
            placeholderTextColor="rgba(245,245,245,0.45)"
            returnKeyType="send"
            editable={!sendingChat}
            onSubmitEditing={() => {
              handleSendProfileMessage();
            }}
          />
          <Animated.View
            style={{
              opacity: chatSendAnim,
              transform: [
                {
                  scale: chatSendAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.9, 1],
                  }),
                },
              ],
            }}
            pointerEvents={chatText.trim().length > 0 ? 'auto' : 'none'}
          >
            <TouchableOpacity
              style={styles.chatSendButton}
              onPress={handleSendProfileMessage}
              accessibilityRole="button"
              accessibilityLabel="Enviar mensagem"
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              {sendingChat ? (
                <ActivityIndicator size="small" color="#000" />
              ) : (
                <Ionicons name="arrow-up" size={18} color="#000" />
              )}
            </TouchableOpacity>
          </Animated.View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Publicações</Text>
          {status === 'loading' ? (
            <ActivityIndicator color="#FFFFFF" size="small" style={styles.sectionLoadingRight} />
          ) : null}
        </View>

        {posts.length === 0 && status !== 'loading' ? (
          <Text style={styles.emptyPostsText}>Ainda não há publicações deste perfil.</Text>
        ) : (
          posts.map(renderPost)
        )}
      </ScrollView>
      {/* Modal de Recentes (somente visualização) */}
      <Modal
        visible={recentModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setRecentModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.recentModalCard}>
            <TouchableOpacity
              style={styles.recentModalCloseIcon}
              onPress={() => setRecentModalVisible(false)}
              accessibilityRole="button"
              accessibilityLabel="Fechar"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="close" size={22} color="#F5F5F5" />
            </TouchableOpacity>
            <Text style={styles.recentModalTitle}>Recentes</Text>
            {recentModalState.type === 'message' ? (
              <Text style={styles.recentModalMessage}>{recentModalState.text}</Text>
            ) : (
              <ScrollView style={styles.recentModalScroll} contentContainerStyle={styles.recentModalScrollContent}>
                {recentModalState.list.map((review) => {
                  return (
                    <View key={review.id} style={[styles.reviewCard, styles.modalReviewCard]}>
                      <View style={[styles.reviewHeader, { flexDirection: 'column', alignItems: 'center' }]}>
                        <View style={[styles.reviewInfo, { width: '100%', alignItems: 'center' }]}> 
                          <Text style={[styles.reviewName, { textAlign: 'center' }]}>
                            {resolveReviewerName(review.reviewer ?? undefined)}
                          </Text>
                          {review.createdAt ? (
                            <Text style={[styles.reviewTimestamp, { marginTop: 2, textAlign: 'center' }]}>
                              {formatRelativeDate(review.createdAt)}
                            </Text>
                          ) : null}
                          <View style={[styles.reviewRating, { marginTop: 6 }]}>
                            {[1, 2, 3, 4, 5].map((i) => (
                              <Ionicons
                                key={i}
                                name={i <= review.rating ? 'star' : 'star-outline'}
                                size={16}
                                color="#F2C94C"
                                style={styles.reviewStar}
                              />
                            ))}
                          </View>
                        </View>
                      </View>
                      {(() => {
                        const sanitized = sanitizeRecentComment(review.comment);
                        return sanitized ? <Text style={styles.reviewComment}>{sanitized}</Text> : null;
                      })()}
                    </View>
                  );
                })}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

async function openOrCreateConversation(participantId: string) {
  const { data } = await api.post('/conversations', { participantId });
  const conversationId = data?.conversation?.id || data?.id || null;
  if (!conversationId) {
    throw new Error('Não foi possível criar a conversa.');
  }
  return String(conversationId);
}


function formatRelativeDate(isoDate: string) {
  const target = new Date(isoDate).getTime();
  const now = Date.now();
  const diff = Math.max(0, Math.floor((now - target) / 1000));
  if (diff < 60) {
    return `${diff}s atrás`;
  }
  const minutes = Math.floor(diff / 60);
  if (minutes < 60) {
    return `${minutes}min atrás`;
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours}h atrás`;
  }
  const days = Math.floor(hours / 24);
  if (days < 30) {
    return `${days}d atrás`;
  }
  const months = Math.floor(days / 30);
  if (months < 12) {
    return `${months}m atrás`;
  }
  const years = Math.floor(months / 12);
  return `${years}a atrás`;
}

// Mesmo formato usado no feed (agora, 3h, 7 nov, 7 nov 2024)
function formatFullDate(dateString: string) {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 1) {
    if (diffSecs < 60) return 'agora';
    if (diffMins < 60) return `${diffMins}min`;
    return `${diffHours}h`;
  }
  if (diffDays < 7) {
    return `${diffDays}d`;
  }
  const dia = date.getDate();
  const mes = date.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
  const ano = date.getFullYear();
  const anoAtual = now.getFullYear();
  if (ano === anoAtual) {
    return `${dia} ${mes}`;
  }
  return `${dia} ${mes} ${ano}`;
}

function formatUserType(value?: string | null) {
  if (!value) return '';
  const v = String(value).trim().toLowerCase();
  const map: Record<string, string> = {
    'chef': 'Chef',
    'chef_profissional': 'Chef',
    'estabelecimento': 'Estabelecimento',
    'establishment': 'Estabelecimento',
    'establishment_owner': 'Estabelecimento',
    'contratante': 'Contratante',
    'hirer': 'Contratante',
    'contractor': 'Contratante',
  };
  if (map[v]) return map[v];
  return v
    .split('_')
    .map((chunk) => chunk ? (chunk.charAt(0).toUpperCase() + chunk.slice(1).toLowerCase()) : '')
    .join(' ');
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1E1E',
  },
  estabAvatarShift: {
    transform: [{ translateX: 2 }],
  },
  estabAvatarAdjust: {
    transform: [{ translateX: 2 }, { scale: 1.06 }],
  },
  contractorAvatarAdjust: {
    transform: [{ translateY: 2 }, { scale: 1.1 }],
  },
  chatBar: {
    alignSelf: 'stretch',
    backgroundColor: '#2A2A2A',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginTop: 24,
    marginBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
  },
  chatIcon: {
    marginRight: 8,
  },
  chatInput: {
    flex: 1,
    color: '#F5F5F5',
    fontSize: 14,
    paddingVertical: 6,
  },
  chatSendButton: {
    marginLeft: 8,
    width: 56,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  scrollContent: {
    paddingBottom: 48,
  },
  coverContainer: {
    height: MIN_HEADER_HEIGHT,
    backgroundColor: '#2A2A2A',
    position: 'relative',
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  coverPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#2A2A2A',
  },
  coverPlaceholderText: {
    color: '#7A7A7A',
    fontSize: 12,
    marginTop: 6,
  },
  backButton: {
    position: 'absolute',
    top: 16,
    left: 16,
    backgroundColor: 'rgba(0,0,0,0.45)',
    padding: 6,
    borderRadius: 999,
    zIndex: 10,
    elevation: 10,
  },
  avatarWrapper: {
    position: 'absolute',
    bottom: -44,
    left: '50%',
    marginLeft: -52,
    borderWidth: 4,
    borderColor: '#1E1E1E',
    borderRadius: 64,
    overflow: 'hidden',
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
  },
  avatarFallback: {
    backgroundColor: '#2E2E2E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userTypeBadge: {
    marginTop: 10,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    alignSelf: 'center',
  },
  userTypeBadgeText: {
    color: '#000000',
    fontSize: 12,
    fontWeight: '600',
  },
  profileCard: {
    marginTop: 56,
    paddingHorizontal: 24,
    paddingTop: 8,
    alignItems: 'center',
  },
  resultChip: {
    paddingHorizontal: 0,
    paddingVertical: 0,
    backgroundColor: 'transparent',
    borderRadius: 0,
    alignSelf: 'center',
    minHeight: 22,
    justifyContent: 'center',
  },
  resultChipText: {
    color: 'rgba(245,245,245,0.45)',
    fontSize: 13,
    fontWeight: '400',
    textAlignVertical: 'center',
    textAlign: 'center',
  },
  profileName: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    marginBottom: 6,
  },
  metaText: {
    color: 'rgba(245,245,245,0.45)',
    fontSize: 13,
    fontWeight: '400',
  },
  metaSeparator: {
    color: 'rgba(245,245,245,0.45)',
    marginHorizontal: 8,
  },
  profileCity: {
    color: '#C5C5C5',
    fontSize: 14,
    marginTop: 4,
    textAlign: 'center',
  },
  profileBio: {
    color: '#E8E8E8',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 10,
    textAlign: 'center',
    marginBottom: 14,
  },
  badge: {
    marginTop: 10,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#2F2F2F',
    borderWidth: 1,
    borderColor: '#3D3D3D',
  },
  badgeText: {
    color: '#F7F7F7',
    fontSize: 12,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 24,
    paddingHorizontal: 16,
  },
  statCard: {
    flex: 1,
    marginHorizontal: 6,
    backgroundColor: '#2A2A2A',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#3A3A3A',
  },
  statValue: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  statLabel: {
    color: '#9E9E9E',
    marginTop: 4,
    fontSize: 12,
  },
  stateCard: {
    marginTop: 24,
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 18,
    backgroundColor: '#2A2A2A',
    borderWidth: 1,
    borderColor: '#3A3A3A',
    alignItems: 'center',
    gap: 8,
  },
  stateTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  stateDescription: {
    color: '#B9B9B9',
    fontSize: 14,
    textAlign: 'center',
  },
  sectionHeader: {
    marginTop: 18,
    marginHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  sectionTitle: {
    color: '#F5F5F5',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
    width: '100%',
  },
  sectionLoadingRight: {
    position: 'absolute',
    right: 0,
  },
  emptyPostsText: {
    color: '#B0B0B0',
    fontSize: 14,
    marginTop: 12,
    alignSelf: 'stretch',
    paddingHorizontal: 16,
    textAlign: 'center',
    width: '100%',
  },
  emptyReviewsText: {
    color: '#B0B0B0',
    fontSize: 14,
    marginTop: 12,
    alignSelf: 'stretch',
    paddingHorizontal: 16,
    textAlign: 'center',
  },
  postCard: {
    marginTop: 16,
    marginHorizontal: 16,
    borderRadius: 18,
    backgroundColor: '#2A2A2A',
    borderWidth: 1,
    borderColor: '#3A3A3A',
    overflow: 'hidden',
  },
  // Cabeçalho/corpo de post no perfil (imitando feed)
  postHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    marginBottom: 8,
  },
  postAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
    marginRight: 10,
    backgroundColor: '#2A2A2A',
  },
  postAvatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 20,
  },
  postName: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  postTime: {
    color: '#9F9F9F',
    fontSize: 12,
    marginTop: 2,
  },
  postContent: {
    color: '#EDEDED',
    fontSize: 14,
    paddingHorizontal: 16,
  },
  postImage: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: '#0F0F0F',
  },
  postCaption: {
    color: '#EDEDED',
    fontSize: 14,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 6,
  },
  postTimestamp: {
    color: '#8A8A8A',
    fontSize: 12,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  reviewsErrorText: {
    color: '#FF9F43',
    fontSize: 13,
    marginTop: 12,
    marginHorizontal: 16,
    textAlign: 'center',
  },
  reviewCard: {
    marginTop: 8,
    marginHorizontal: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#262626',
    borderWidth: 0,
    borderColor: 'transparent',
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reviewAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  reviewAvatarPlaceholder: {
    backgroundColor: '#3A3A3A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewInfo: {
    flex: 1,
  },
  reviewName: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  reviewTimestamp: {
    color: '#9F9F9F',
    fontSize: 12,
    marginTop: 2,
  },
  reviewRating: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reviewStar: {
    marginLeft: 2,
  },
  reviewComment: {
    marginTop: 10,
    color: '#E0E0E0',
    fontSize: 14,
    lineHeight: 20,
  },
  modalReviewCard: {
    marginHorizontal: 0,
    alignSelf: 'stretch',
    width: '100%',
  },
  primaryButton: {
    marginTop: 8,
    backgroundColor: '#E76F51',
    borderRadius: 999,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  primaryButtonText: {
    color: '#0F0F0F',
    fontSize: 14,
    fontWeight: '700',
  },
  unavailableTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  unavailableDescription: {
    color: '#B0B0B0',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 16,
  },
  recentSection: {
    alignSelf: 'stretch',
    backgroundColor: '#2a2a2a',
    borderRadius: 20,
    paddingTop: 8,
    paddingBottom: 4,
    paddingHorizontal: 12,
    marginTop: 16,
    marginHorizontal: 16,
    position: 'relative',
  },
  recentTitle: {
    color: '#F5F5F5',
    fontWeight: '700',
    fontSize: 15,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 8,
  },
  recentCenterOverlay: {
    position: 'absolute',
    left: 12,
    right: 12,
    top: 24,
    bottom: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentEmptyText: {
    color: 'rgba(245,245,245,0.75)',
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  recentBody: {
    minHeight: 84,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 2,
  },
  recentMoreButton: {
    backgroundColor: 'transparent',
    borderRadius: 12,
    paddingHorizontal: 6,
    paddingVertical: 2,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  recentMoreText: {
    color: 'rgba(245,245,245,0.7)',
    fontSize: 18,
    lineHeight: 18,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 0,
  },
  recentModalCard: {
    width: '96%',
    height: '36%',
    backgroundColor: '#1E1E1E',
    borderRadius: 12,
    paddingVertical: 18,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  recentModalTitle: {
    color: '#F5F5F5',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  recentModalScroll: {
    width: '100%',
    alignSelf: 'stretch',
    marginTop: 12,
  },
  recentModalScrollContent: {
    paddingBottom: 12,
  },
  recentModalMessage: {
    color: 'rgba(245,245,245,0.7)',
    fontSize: 14,
    marginTop: 112,
    marginBottom: 12,
  },
  recentModalCloseIcon: {
    position: 'absolute',
    top: 8,
    left: 8,
    padding: 6,
    borderRadius: 16,
    backgroundColor: 'transparent',
    zIndex: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#2a2a2a',
    width: '100%',
    alignSelf: 'center',
    marginHorizontal: -16,
    marginVertical: 4,
  },
  visitorTagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
    marginBottom: 8,
  },
  visitorTag: {
    width: 92,
    flexBasis: 92,
    borderRadius: 14,
    paddingHorizontal: 6,
    paddingVertical: 4,
    marginHorizontal: 4,
    marginVertical: 3,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
  },
  visitorTagRole: {
    backgroundColor: '#E76F51',
  },
  visitorTagInterest: {
    backgroundColor: '#FFFFFF',
  },
  visitorTagText: {
    fontSize: 11,
    fontWeight: '700',
  },
  visitorTagRoleText: {
    color: '#FFFFFF',
  },
  visitorTagInterestText: {
    color: '#111111',
  },
});
