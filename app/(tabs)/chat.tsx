import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  DeviceEventEmitter,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../contexts/AuthContext';
import { api, apiBaseUrl } from '../../services/api';


type ConversationParticipant = {
  id: string;
  name: string;
  establishmentName?: string | null;
  profilePicture?: string | null;
  city?: string | null;
  userType?: string | null;
};

type ConversationMessage = {
  id: string;
  content?: string | null;
  attachmentUrl?: string | null;
  createdAt: string;
  readAt?: string | null;
  sender?: {
    id: string;
    name?: string | null;
    profilePicture?: string | null;
  } | null;
};

type ConversationContext = {
  negotiationId?: string | null;
  postId?: string | null;
  role?: string | null;
  interest?: string | null;
  postCaption?: string | null;
};

type Conversation = {
  id: string;
  createdAt: string;
  lastMessageAt: string;
  participants: ConversationParticipant[];
  lastMessage: ConversationMessage | null;
  context?: ConversationContext | null;
};

type ConversationResponse = {
  success: boolean;
  conversations: Conversation[];
};

// Resolve o nome de exibição preferindo establishmentName para estabelecimentos
const resolveDisplayName = (user?: { name?: string | null; establishmentName?: string | null; userType?: string | null }) => {
  const normalizedType = String(user?.userType || '').trim().toUpperCase();
  const est = (user?.establishmentName || '').trim();
  if (est && (!normalizedType || normalizedType === 'ESTABELECIMENTO' || normalizedType === 'ESTABLISHMENT')) {
    return est;
  }
  const fallback = (user?.name || '').trim();
  return fallback || est || 'Usuário';
};

// Tela principal de mensagens com lista de conversas e filtros
export default function ChatScreen() {
  const { isGuest, user } = useAuth();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [filter, setFilter] = useState<'lidas' | 'nao_lidas' | 'todas'>('todas');
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recentlyOpenedRef = useRef<Set<string>>(new Set());
  const [lastReadMap, setLastReadMap] = useState<Record<string, string>>({});
  const LAST_READ_KEY = 'chat:lastRead:v1';

  const TAGS: { key: 'todas' | 'lidas' | 'nao_lidas'; label: string }[] = [
    { key: 'todas', label: 'todas' },
    { key: 'lidas', label: 'lidas' },
    { key: 'nao_lidas', label: 'não lidas' },
  ];

  const tagAnimsRef = useRef<Record<string, Animated.Value>>(
    Object.fromEntries(TAGS.map((t) => [t.key, new Animated.Value(t.key === filter ? 1 : 0)]))
  );

  // Anima a transição entre os filtros de conversas
  const animateToFilter = (next: 'lidas' | 'nao_lidas' | 'todas') => {
    TAGS.forEach((t) => {
      Animated.timing(tagAnimsRef.current[t.key], {
        toValue: t.key === next ? 1 : 0,
        duration: 180,
        useNativeDriver: true,
      }).start();
    });
  };

  const viewerId = user?.id ? String(user.id) : undefined;

  // Converte path relativo ou absoluto em URI completa para imagens
  const resolveAvatarUri = (path?: string | null) => {
    if (!path) return null;
    if (path.startsWith('http')) {
      return path;
    }
    return `${apiBaseUrl}${path.startsWith('/') ? path : `/${path}`}`;
  };

  // Formata timestamp em formato relativo (hoje, ontem, data)
  const formatMessageTimestamp = (value?: string | null) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    const now = new Date();
    const isSameDay = date.toDateString() === now.toDateString();
    if (isSameDay) {
      return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    }
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) {
      return 'Ontem';
    }
    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  };

  // Busca a lista de conversas do usuário autenticado
  const fetchConversations = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      try {
        setError(null);
        const { data } = await api.get<ConversationResponse>('/conversations', {
          params: { limit: 50 },
        });
        if (data?.success && Array.isArray(data.conversations)) {
          setConversations(data.conversations);
        } else {
          setConversations([]);
        }
      } catch (fetchError: any) {
        const message =
          fetchError?.response?.data?.message ??
          fetchError?.message ??
          'Não foi possível carregar suas conversas.';
        setError(message);
      } finally {
        if (isRefresh) {
          setRefreshing(false);
        } else {
          setLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    if (!isGuest) {
      fetchConversations();
    }
  }, [fetchConversations, isGuest]);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('conversation:opened', (id: string) => {
      if (id) {
        recentlyOpenedRef.current.add(id);
        const nowIso = new Date().toISOString();
        setLastReadMap((prev) => {
          const next = { ...prev, [id]: nowIso };
          AsyncStorage.setItem(LAST_READ_KEY, JSON.stringify(next)).catch(() => {});
          return next;
        });
        setTimeout(() => {
          recentlyOpenedRef.current.delete(id);
        }, 8000);
      }
    });
    return () => {
      sub.remove();
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(LAST_READ_KEY);
        if (!mounted) return;
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            setLastReadMap(parsed);
          }
        }
      } catch {}
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Prepara e filtra as conversas para exibição com base no filtro ativo
  const preparedConversations = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return conversations
      .filter((conversation) => Boolean(conversation.lastMessage))
      .map((conversation) => {
        const participant =
          conversation.participants.find((p) => (viewerId ? String(p.id) !== viewerId : true)) ??
          conversation.participants[0];
        const displayName = resolveDisplayName(participant);
        const avatarUri = resolveAvatarUri(participant?.profilePicture);
        const isMine = conversation.lastMessage?.sender?.id
          ? String(conversation.lastMessage.sender.id) === viewerId
          : false;
        const serverUnread = Boolean(conversation.lastMessage && !conversation.lastMessage.readAt && !isMine);
        const clientReadIso = lastReadMap[conversation.id];
        let clientHasRead = false;
        if (clientReadIso && conversation.lastMessage?.createdAt) {
          const seenAt = new Date(clientReadIso).getTime();
          const lastAt = new Date(conversation.lastMessage.createdAt).getTime();
          if (!Number.isNaN(seenAt) && !Number.isNaN(lastAt) && seenAt >= lastAt) {
            clientHasRead = true;
          }
        }
        const isUnread = recentlyOpenedRef.current.has(conversation.id) ? false : (serverUnread && !clientHasRead);
        const preview = conversation.lastMessage?.content?.trim()
          ? conversation.lastMessage.content.trim()
          : conversation.lastMessage?.attachmentUrl
          ? 'Arquivo enviado'
          : 'Conversa iniciada';
        const timeLabel = formatMessageTimestamp(
          conversation.lastMessage?.createdAt ?? conversation.lastMessageAt ?? conversation.createdAt
        );
        const contextSummary = conversation.context
          ? [
              conversation.context.role ? `Vaga: ${conversation.context.role}` : null,
              conversation.context.postCaption ? conversation.context.postCaption : null,
            ]
              .filter(Boolean)
              .join(' • ')
          : null;

        return {
          conversation,
          participant,
          displayName,
          avatarUri,
          isMine,
          isUnread,
          preview,
          timeLabel,
          contextSummary,
        };
      })
      .filter((item) => {
        if (filter === 'nao_lidas' && !item.isUnread) return false;
        if (filter === 'lidas' && item.isUnread) return false;
        if (!normalizedQuery) return true;
        const haystack = `${item.displayName} ${item.participant?.city ?? ''} ${item.contextSummary ?? ''}`.toLowerCase();
        return haystack.includes(normalizedQuery);
      });
  }, [conversations, filter, query, viewerId]);

  // Recarrega a lista de conversas ao fazer pull-to-refresh
  const handleRefresh = () => {
    fetchConversations(true);
  };

  if (isGuest) {
    return (
      <View style={[styles.container, { paddingHorizontal: 24 }]}>
        <Text style={{ color: '#fff', fontSize: 16, marginBottom: 16, textAlign: 'center' }}>
          Faça login para usar o chat.
        </Text>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <TouchableOpacity
            onPress={() => router.replace('/login')}
            style={{ backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8 }}
          >
            <Text style={{ color: '#111', fontWeight: '700' }}>Ir para login</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.replace('/(tabs)/home')}
            style={{ borderColor: '#fff', borderWidth: 1, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8 }}
          >
            <Text style={{ color: '#fff', fontWeight: '700' }}>Voltar ao feed</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.pageTitle}>Mensagens</Text>
        <View style={[styles.searchBar, { borderColor: isFocused ? '#FFFFFF' : '#2E2E2E' }]}>
          <Ionicons
            name='search'
            size={20}
            color={isFocused ? '#FFFFFF' : '#B0B0B0'}
            style={{ marginRight: 8 }}
          />
          <TextInput
            style={styles.searchInput}
            placeholder='Buscar pessoas'
            placeholderTextColor='#8A8A8A'
            selectionColor='#FFFFFF'
            cursorColor='#FFFFFF'
            value={query}
            onChangeText={setQuery}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            returnKeyType='search'
            autoCapitalize='none'
            autoCorrect={false}
          />
        </View>

        <View style={styles.tagsRow}>
          {TAGS.map((t) => {
            const active = filter === (t.key as typeof filter);
            const anim = tagAnimsRef.current[t.key];
            const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] });
            const glowOpacity = anim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.12] });

            return (
              <Animated.View key={t.key} style={{ transform: [{ scale }] }}>
                <Pressable
                  onPress={() => {
                    if (filter !== t.key) {
                      setFilter(t.key as typeof filter);
                      animateToFilter(t.key);
                    }
                  }}
                  accessibilityRole='button'
                  accessibilityState={{ selected: active }}
                  style={[styles.tag, active && styles.tagActive]}
                >
                  <Animated.View pointerEvents='none' style={[styles.tagGlow, { opacity: glowOpacity }]} />
                  <Text style={[styles.tagText, active && styles.tagTextActive]}>{t.label}</Text>
                </Pressable>
              </Animated.View>
            );
          })}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 140, flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor='#FFFFFF' />}
      >
        {loading ? (
          <View style={styles.stateContainer}>
            <ActivityIndicator color='#FFFFFF' />
            <Text style={styles.stateText}>Carregando mensagens...</Text>
          </View>
        ) : error ? (
          <View style={styles.stateContainer}>
            <Text style={styles.stateText}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={() => fetchConversations()}>
              <Text style={styles.retryButtonText}>Tentar novamente</Text>
            </TouchableOpacity>
          </View>
        ) : preparedConversations.length === 0 ? (
          <View style={styles.stateContainer}>
            <Text style={styles.stateText}>Nenhuma conversa encontrada.</Text>
          </View>
        ) : (
          preparedConversations.map((item) => {
            const unreadLabel = item.isUnread ? '1' : null;
            const contextPayload = item.conversation.context
              ? encodeURIComponent(JSON.stringify(item.conversation.context))
              : undefined;
            return (
              <TouchableOpacity
                key={item.conversation.id}
                style={styles.chatCard}
                onPress={() =>
                  router.push({
                    pathname: '/chat/[id]',
                    params: {
                      id: item.conversation.id,
                      name: item.displayName,
                      establishmentName: item.participant?.establishmentName ?? undefined,
                      userType: item.participant?.userType ?? undefined,
                      context: contextPayload,
                    },
                  })
                }
                accessibilityRole='button'
                accessibilityLabel={`Abrir conversa com ${item.displayName}`}
              >
                {item.avatarUri ? (
                  <Image source={{ uri: item.avatarUri }} style={styles.chatAvatar} />
                ) : (
                  <View style={[styles.chatAvatar, { backgroundColor: '#6A6A6A', alignItems: 'center', justifyContent: 'center' }]}>
                    <Ionicons name="person" size={18} color="#E0E0E0" />
                  </View>
                )}
                <View style={styles.chatContent}>
                <View style={styles.chatTopRow}>
                  <Text style={styles.chatName}>{item.displayName}</Text>
                  <Text style={styles.chatTime}>{item.timeLabel}</Text>
                </View>
                {item.contextSummary && item.preview === 'Conversa iniciada' ? <Text style={styles.chatContext}>{item.contextSummary}</Text> : null}
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={styles.chatLastMessage} numberOfLines={1}>
                    {item.isMine ? `Você: ${item.preview}` : item.preview}
                    </Text>
                    {unreadLabel ? (
                      <View style={styles.chatBadge}>
                        <Text style={styles.chatBadgeText}>{unreadLabel}</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1E1E',
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 24,
    alignItems: 'center',
    marginTop: 20,
  },
  pageTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 12,
    textAlign: 'center',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#262626',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    width: '100%',
    marginTop: 12,
  },
  searchInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
  },
  tagsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 24,
    justifyContent: 'center',
    width: '100%',
  },
  tag: {
    borderWidth: 1,
    borderColor: '#2E2E2E',
    backgroundColor: '#262626',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    position: 'relative',
    overflow: 'hidden',
  },
  tagActive: {
    borderColor: '#E76F51',
    backgroundColor: '#33221D',
  },
  tagText: {
    color: '#B0B0B0',
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'capitalize',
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
  separator: {
    width: '100%',
    height: 1,
    backgroundColor: '#2E2E2E',
    marginTop: 28,
  },
  chatCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#262626',
    marginHorizontal: 16,
    marginTop: 12,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#2E2E2E',
  },
  chatAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    marginRight: 12,
  },
  chatContent: {
    flex: 1,
    justifyContent: 'center',
    marginRight: 8,
  },
  chatTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  chatName: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    flex: 1,
    marginRight: 8,
  },
  chatTime: {
    color: '#8A8A8A',
    fontSize: 12,
    fontWeight: '500',
  },
  chatLastMessage: {
    color: '#B0B0B0',
    fontSize: 14,
    maxWidth: '70%',
  },
  chatContext: {
    color: '#D9D9D9',
    fontSize: 12,
    marginBottom: 2,
  },
  chatBadge: {
    backgroundColor: '#E76F51',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    marginLeft: 'auto',
  },
  chatBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  stateContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  stateText: {
    color: '#FFFFFF',
    marginTop: 16,
    fontSize: 14,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});

