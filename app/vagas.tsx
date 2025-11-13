import Octicons from '@expo/vector-icons/Octicons';
import { useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import { Animated, Dimensions, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function VagasScreen({ onBackPress }: { onBackPress?: () => void } = {}) {
  const router = useRouter();

  const TOP_TAGS = ['Concluídas', 'Interesses', 'Em andamento'] as const;
  const BOTTOM_TAG = 'Todas';
  const ALL_TAGS = [...TOP_TAGS, BOTTOM_TAG];

  const [activeTag, setActiveTag] = useState<string>(BOTTOM_TAG);
  const tagAnimsRef = useRef<Record<string, Animated.Value>>(
    Object.fromEntries(ALL_TAGS.map((t) => [t, new Animated.Value(t === BOTTOM_TAG ? 1 : 0)])) as Record<string, Animated.Value>
  );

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
        <Octicons name="chevron-left" size={30} color="#fff" />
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
        {/* Espaço para conteúdo abaixo do header fixo */}

        {/* Placeholder para os cards de vagas (futuro) */}
        <View style={styles.placeholder}>
          <Text style={styles.placeholderText}>Em breve: cards de vagas</Text>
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
    paddingTop: 180, // reserva espaço para título + tags fixas (duas linhas)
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
});
