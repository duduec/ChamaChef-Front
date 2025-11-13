import { Ionicons } from '@expo/vector-icons';
import Octicons from '@expo/vector-icons/Octicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, Image, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { apiBaseUrl } from '../services/api';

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

export default function VagasScreen({ onBackPress }: { onBackPress?: () => void } = {}) {
  const router = useRouter();
  const [interests, setInterests] = useState<InterestCard[]>([]);

  const TOP_TAGS = ['Concluídas', 'Interesses', 'Em andamento'] as const;
  const BOTTOM_TAG = 'Todas';
  const ALL_TAGS = [...TOP_TAGS, BOTTOM_TAG];

  const [activeTag, setActiveTag] = useState<string>(BOTTOM_TAG);
  const tagAnimsRef = useRef<Record<string, Animated.Value>>(
    Object.fromEntries(ALL_TAGS.map((t) => [t, new Animated.Value(t === BOTTOM_TAG ? 1 : 0)])) as Record<string, Animated.Value>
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

  useEffect(() => {
    loadInterests();
  }, [loadInterests]);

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
        <View style={styles.singleTagRow}>
          {(() => {
            const tag = BOTTOM_TAG;
            const active = activeTag === tag;
            const anim = tagAnimsRef.current[tag];
            const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] });
            const glowOpacity = anim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.12] });
            return (
              <Animated.View style={{ transform: [{ scale }] }}>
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
          })()}
        </View>
      </View>

  <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Cards de interesse */}
        {(activeTag === 'Interesses' || activeTag === 'Todas') && interests.length > 0 ? (
          interests.map((interest, index) => (
            <View key={`${interest.postId}-${index}`} style={styles.interestCard}>
              <View style={styles.cardHeader}>
                {interest.profilePicture ? (
                  <Image
                    source={{ 
                      uri: interest.profilePicture.startsWith('http') 
                        ? interest.profilePicture 
                        : `${apiBaseUrl}${interest.profilePicture}` 
                    }}
                    style={styles.avatar}
                  />
                ) : (
                  <Image
                    source={require('../assets/images/3DCCHEF.png')}
                    style={styles.avatar}
                  />
                )}
                <View style={styles.cardInfo}>
                  <Text style={styles.cardName}>{interest.userName}</Text>
                  <Text style={styles.cardDate}>{formatRelativeDate(interest.timestamp)}</Text>
                  <Text style={styles.cardType}>cargo: ???</Text>
                </View>
              </View>
              <View style={styles.statusTag}>
                <Text style={styles.statusTagText}>Interesses</Text>
              </View>
              <TouchableOpacity style={styles.completeButton}>
                <Text style={styles.completeButtonText}>concluir</Text>
              </TouchableOpacity>
              <View style={styles.cardActions}>
                <TouchableOpacity style={styles.actionButton}>
                  <Ionicons name="person-outline" size={20} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionButton}>
                  <Ionicons name="chatbubble-outline" size={20} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>
          ))
        ) : (activeTag === 'Interesses' || activeTag === 'Todas') && interests.length === 0 ? (
          <View style={styles.placeholder}>
            <Text style={styles.placeholderText}>Nenhum interesse registrado ainda</Text>
          </View>
        ) : (
          <View style={styles.placeholder}>
            <Text style={styles.placeholderText}>Em breve: cards de vagas</Text>
          </View>
        )}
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
});
