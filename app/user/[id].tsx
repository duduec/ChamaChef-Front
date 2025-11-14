import { Ionicons } from '@expo/vector-icons';
import Octicons from '@expo/vector-icons/Octicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Animated, Easing,
    Image,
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

type RemoteProfile = {
  id: string | number;
  name?: string | null;
  bio?: string | null;
  city?: string | null;
  age?: number | null;
  userType?: string | null;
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

type Status = 'idle' | 'loading' | 'success' | 'error';

const MIN_HEADER_HEIGHT = 180;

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
      city: ensureSingleValue(params.city),
      profilePicture: ensureSingleValue(params.profilePicture),
      userType: ensureSingleValue(params.userType),
      coverPicture: ensureSingleValue(params.coverPicture),
      interest: ensureSingleValue(params.interest),
    };
    const hasExtraData =
      !!seededProfile.name ||
      !!seededProfile.city ||
      !!seededProfile.profilePicture ||
      !!seededProfile.userType ||
      !!seededProfile.interest;
    return hasExtraData ? seededProfile : null;
  }, [params.city, params.interest, params.name, params.profilePicture, params.userType, userId]);

  const [profile, setProfile] = useState<RemoteProfile | null>(optimisticProfile);
  const [posts, setPosts] = useState<UserPost[]>([]);
  const [status, setStatus] = useState<Status>(optimisticProfile ? 'idle' : 'loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [recentModalVisible, setRecentModalVisible] = useState(false);
  const [chatText, setChatText] = useState('');
  const chatSendAnim = useRef(new Animated.Value(0)).current;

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

        setProfile(remoteProfile);
        setPosts(Array.isArray(remotePosts) ? remotePosts : []);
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

  const specialties = useMemo(() => {
    if (!profile) return [];
    if (Array.isArray(profile.specialties) && profile.specialties.length > 0) {
      return profile.specialties;
    }
    if (Array.isArray(profile.tags) && profile.tags.length > 0) {
      return profile.tags;
    }
    if (profile.interest) {
      return [profile.interest];
    }
    return [];
  }, [profile]);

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
      {post.imageUrl ? (
        <Image
          source={{ uri: resolveMediaUrl(post.imageUrl) }}
          resizeMode="cover"
          style={styles.postImage}
        />
      ) : null}
      {post.caption ? <Text style={styles.postCaption}>{post.caption}</Text> : null}
      {post.createdAt ? (
        <Text style={styles.postTimestamp}>{formatRelativeDate(post.createdAt)}</Text>
      ) : null}
    </View>
  );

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
        contentContainerStyle={styles.scrollContent}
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
              <Image
                source={(() => {
                  console.log('Profile userType:', profile?.userType, 'Type:', typeof profile?.userType);
                  const normalizedType = String(profile?.userType || '').toUpperCase();
                  console.log('Normalized type:', normalizedType);
                  if (normalizedType === 'ESTABELECIMENTO' || normalizedType === 'ESTABLISHMENT') return require('../../assets/images/3DESTABELECIMENTO.png');
                  if (normalizedType === 'CONTRATANTE' || normalizedType === 'CONTRACTOR' || normalizedType === 'HIRER') return require('../../assets/images/3DMAO.png');
                  return require('../../assets/images/3DCCHEF.png');
                })()}
                style={[
                  styles.avatar,
                  (String(profile?.userType || '').toUpperCase() === 'ESTABELECIMENTO' || String(profile?.userType || '').toUpperCase() === 'ESTABLISHMENT') && styles.estabAvatarAdjust,
                  (String(profile?.userType || '').toUpperCase() === 'CONTRATANTE' || String(profile?.userType || '').toUpperCase() === 'CONTRACTOR' || String(profile?.userType || '').toUpperCase() === 'HIRER') && styles.contractorAvatarAdjust,
                ]}
                resizeMode="cover"
              />
            )}
          </View>
        </View>

        <View style={styles.profileCard}>
          <Text style={styles.profileName}>{profile?.name ?? 'Usuário ChamaChef'}</Text>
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
              {profile?.city ? <Text style={styles.metaText}>{profile.city}</Text> : null}
            </View>
          )}
          {profile?.bio ? <Text style={styles.profileBio}>{profile.bio}</Text> : null}
          {/* Linha movida para imediatamente após a biografia */}
          <View style={styles.divider} />
        </View>

        {/* Card de Recentes */}
        <View style={styles.recentSection}>
          <Text style={styles.recentTitle}>Recentes</Text>
          <View style={styles.recentCenterOverlay} pointerEvents="none">
            <Text style={styles.recentEmptyText}>Ainda não há itens no cardápio.</Text>
          </View>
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
            onSubmitEditing={() => {/* ação futura de envio */}}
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
              onPress={() => {/* ação futura de envio */}}
              accessibilityRole="button"
              accessibilityLabel="Enviar mensagem"
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Ionicons name="arrow-up" size={18} color="#fff" />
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
            <Text style={styles.recentModalMessage}>Sem recentes.</Text>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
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

function formatUserType(value?: string | null) {
  if (!value) return '';
  return value
    .split('_')
    .map(chunk => chunk.charAt(0).toUpperCase() + chunk.slice(1))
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
    padding: 4,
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
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#242424',
    borderWidth: 1,
    borderColor: '#2F2F2F',
  },
  chipText: {
    color: '#E2E2E2',
    fontSize: 12,
    fontWeight: '500',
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
  postCard: {
    marginTop: 16,
    marginHorizontal: 16,
    borderRadius: 18,
    backgroundColor: '#2A2A2A',
    borderWidth: 1,
    borderColor: '#3A3A3A',
    overflow: 'hidden',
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
    width: '88%',
    maxWidth: 520,
    height: '36%',
    backgroundColor: '#1E1E1E',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
  },
  recentModalTitle: {
    color: '#F5F5F5',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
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
});
