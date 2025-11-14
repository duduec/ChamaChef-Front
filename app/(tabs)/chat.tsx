import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import { Animated, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../contexts/AuthContext';

export default function ChatScreen() {
  const { isGuest } = useAuth();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [filter, setFilter] = useState<'lidas' | 'nao_lidas' | 'todas'>('todas');
  // Mock de conversas (lastMessage marcada se for minha)
  const chats = [
    {
      id: '1',
      name: 'João Silva',
      time: '10:30',
      lastMessage: 'Olá! Vi sua publicação sobre a vaga...',
      unread: 12,
      avatar: require('../../assets/images/3DCCHEF.png'),
      isMine: true,
    },
    {
      id: '2',
      name: 'Restaurante Bella Vista',
      time: 'Ontem',
      lastMessage: 'Obrigado pelo interesse! Podemos conversar?',
      unread: 0,
      avatar: require('../../assets/images/3DESTABELECIMENTO.png'),
      isMine: false,
    },
    {
      id: '3',
      name: 'Maria Santos',
      time: '12/11',
      lastMessage: 'Perfeito! Vamos marcar para amanhã então.',
      unread: 0,
      avatar: require('../../assets/images/3DMAO.png'),
      isMine: false,
    },
  ];

  const TAGS: Array<{ key: 'todas' | 'lidas' | 'nao_lidas'; label: string }> = [
    { key: 'todas', label: 'todas' },
    { key: 'lidas', label: 'lidas' },
    { key: 'nao_lidas', label: 'não lidas' },
  ];

  // Animated values para dar feedback visual ao trocar de filtro
  const tagAnimsRef = useRef<Record<string, Animated.Value>>(
    Object.fromEntries(
      TAGS.map((t) => [t.key, new Animated.Value(t.key === filter ? 1 : 0)])
    )
  );

  const animateToFilter = (next: 'lidas' | 'nao_lidas' | 'todas') => {
    TAGS.forEach((t) => {
      Animated.timing(tagAnimsRef.current[t.key], {
        toValue: t.key === next ? 1 : 0,
        duration: 180,
        useNativeDriver: true,
      }).start();
    });
  };

  if (isGuest) {
    return (
      <View style={[styles.container, { paddingHorizontal: 24 }]}>
        <Text style={{ color: '#fff', fontSize: 16, marginBottom: 16, textAlign: 'center' }}>
          Faça login para usar o chat.
        </Text>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <TouchableOpacity onPress={() => router.replace('/login')} style={{ backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8 }}>
            <Text style={{ color: '#111', fontWeight: '700' }}>Ir para login</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.replace('/(tabs)/home')} style={{ borderColor: '#fff', borderWidth: 1, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8 }}>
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
        <View
          style={[
            styles.searchBar,
            { borderColor: isFocused ? '#FFFFFF' : '#2E2E2E' },
          ]}
        >
          <Ionicons name="search" size={20} color={isFocused ? '#FFFFFF' : '#B0B0B0'} style={{ marginRight: 8 }} />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar pessoas"
            placeholderTextColor="#8A8A8A"
            selectionColor="#FFFFFF"
            cursorColor="#FFFFFF"
            value={query}
            onChangeText={setQuery}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            returnKeyType="search"
            autoCapitalize="none"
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
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={[styles.tag, active && styles.tagActive]}
                >
                  {/* Glow animado */}
                  <Animated.View
                    pointerEvents="none"
                    style={[styles.tagGlow, { opacity: glowOpacity }]}
                  />
                  <Text style={[styles.tagText, active && styles.tagTextActive]}>{t.label}</Text>
                </Pressable>
              </Animated.View>
            );
          })}
        </View>
        <View style={styles.separator} />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
        {chats.map((c) => {
          const unreadLabel = c.unread > 9 ? '9+' : c.unread > 0 ? String(c.unread) : null;
          return (
            <TouchableOpacity
              key={c.id}
              style={styles.chatCard}
              onPress={() =>
                router.push({ pathname: '/chat/[id]', params: { id: c.id, name: c.name } })
              }
              accessibilityRole="button"
              accessibilityLabel={`Abrir conversa com ${c.name}`}
            >
              <Image source={c.avatar} style={styles.chatAvatar} />
              <View style={styles.chatContent}>
                <View style={styles.chatTopRow}>
                  <Text style={styles.chatName}>{c.name}</Text>
                  <Text style={styles.chatTime}>{c.time}</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={styles.chatLastMessage} numberOfLines={1}>
                    {c.isMine ? `Você: ${c.lastMessage}` : c.lastMessage}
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
        })}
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
    paddingBottom: 12,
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
    marginTop: 16,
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
});