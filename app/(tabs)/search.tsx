import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
    Animated,
    FlatList,
    Image,
    Keyboard,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    TouchableWithoutFeedback,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../contexts/AuthContext';
import { api, apiBaseUrl } from '../../services/api';

type SearchResult = {
  id: number;
  name: string;
  establishmentName?: string | null;
  city?: string | null;
  profilePicture?: string | null;
  coverPicture?: string | null;
  userType?: string | null;
  role?: string | null;
  interest?: string | null;
  tags?: string[] | null;
};

type SearchResponse = {
  results: SearchResult[];
  count: number;
};

const MIN_QUERY_LENGTH = 2;

export default function SearchScreen() {
  const router = useRouter();
  const { token, user: authUser } = useAuth();
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isFocused, setIsFocused] = useState(false);
  const [skeletonOpacity] = useState(new Animated.Value(1));
  const [resultsOpacity] = useState(new Animated.Value(0));
  const currentUserId = authUser?.id ? String(authUser.id) : null;

  const trimmedQuery = query.trim();
  const isQueryTooShort =
    trimmedQuery.length > 0 && trimmedQuery.length < MIN_QUERY_LENGTH;

  useEffect(() => {
    if (trimmedQuery.length < MIN_QUERY_LENGTH) {
      setDebouncedQuery('');
      setResults([]);
      setStatus('idle');
      setErrorMessage(null);
      return;
    }

    const handler = setTimeout(() => {
      setDebouncedQuery(trimmedQuery);
    }, 350);

    return () => clearTimeout(handler);
  }, [trimmedQuery]);

  useEffect(() => {
    if (!debouncedQuery) {
      return;
    }

    let isMounted = true;
    const controller = new AbortController();

    async function fetchUsers() {
      setStatus('loading');
      setErrorMessage(null);
      
      // Reset animations
      skeletonOpacity.setValue(1);
      resultsOpacity.setValue(0);

      try {
        const response = await api.get<SearchResponse>('/users/search', {
          params: { q: debouncedQuery, limit: 20 },
          signal: controller.signal,
          ...(token
            ? {
                headers: {
                  Authorization: `Bearer ${token}`,
                },
              }
            : {}),
        });

        if (!isMounted) return;

        // Fade out skeleton
        Animated.timing(skeletonOpacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }).start(() => {
          // Update results
          setResults(response.data?.results ?? []);
          setStatus('success');
          
          // Fade in results
          Animated.timing(resultsOpacity, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }).start();
        });
      } catch (error: any) {
        if (controller.signal.aborted || !isMounted) return;

        const message =
          error?.response?.data?.error ??
          'Não foi possível buscar usuários. Tente novamente.';

        setStatus('error');
        setErrorMessage(message);
      }
    }

    fetchUsers();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [debouncedQuery, token]);

  const handleSubmitEditing = () => {
    const nextQuery = trimmedQuery;
    if (nextQuery.length >= MIN_QUERY_LENGTH) {
      setDebouncedQuery(nextQuery);
    }
  };

  const emptyState = useMemo(() => {
    if (trimmedQuery.length === 0) {
      return {
        title: '',
        description: '',
      };
    }
    if (isQueryTooShort) {
      return {
        title: '',
        description: '',
      };
    }
    if (status === 'loading') {
      return {
        title: 'Buscando usuários...',
        description: '',
      };
    }
    if (status === 'error') {
      return {
        title: 'Algo deu errado',
        description: errorMessage ?? 'Tente novamente em instantes.',
      };
    }
    return {
      title: 'Nenhum usuário encontrado',
      description: '',
    };
  }, [trimmedQuery.length, isQueryTooShort, status, errorMessage]);

  const resolveAvatarUri = (path?: string | null) => {
    if (!path) return null;
    return path.startsWith('http') ? path : `${apiBaseUrl}${path}`;
  };

  const formatUserType = (value?: string | null) => {
    if (!value) return '';
    return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
  };

  const resolveDisplayName = (user: Partial<SearchResult>) => {
    const normalizedType = String(user.userType || '').toUpperCase();
    if ((normalizedType === 'ESTABELECIMENTO' || normalizedType === 'ESTABLISHMENT') && user.establishmentName && user.establishmentName.trim()) {
      return user.establishmentName.trim();
    }
    return (user.name || '').trim();
  };

  const handleOpenResult = (result: SearchResult) => {
    if (!result?.id) return;
    const resolvedId = String(result.id);

    if (currentUserId && resolvedId === currentUserId) {
      router.push('/(tabs)/profile');
      return;
    }

    const params: { id: string; name?: string; establishmentName?: string; city?: string; profilePicture?: string; coverPicture?: string; userType?: string; role?: string; interest?: string } = { 
      id: resolvedId 
    };
    const resolvedName = resolveDisplayName(result);
    if (resolvedName) params.name = resolvedName;
    if (result.establishmentName) params.establishmentName = result.establishmentName;
    if (result.city) params.city = result.city;
    if (result.profilePicture) params.profilePicture = result.profilePicture;
     if (result.coverPicture) params.coverPicture = result.coverPicture;
    if (result.userType) params.userType = result.userType;
    if (result.role) params.role = result.role;
    if (result.interest) params.interest = result.interest;
    router.push({ pathname: '/user/[id]', params });
  };

  const renderResultItem = ({ item }: { item: SearchResult }) => (
    <Pressable
      style={({ pressed }) => [
        styles.resultCard,
        pressed ? { opacity: 0.9, transform: [{ scale: 0.99 }] } : null,
      ]}
      onPress={() => handleOpenResult(item)}
    >
      {item.profilePicture && item.profilePicture.trim() !== '' ? (
        <Image source={{ uri: resolveAvatarUri(item.profilePicture) ?? undefined }} style={styles.resultAvatar} />
      ) : (
        <Image
          source={(() => {
            const normalizedType = String(item.userType || '').toUpperCase();
            if (normalizedType === 'ESTABELECIMENTO' || normalizedType === 'ESTABLISHMENT') return require('../../assets/images/3DESTABELECIMENTO.png');
            if (normalizedType === 'CONTRATANTE' || normalizedType === 'CONTRACTOR' || normalizedType === 'HIRER') return require('../../assets/images/3DMAO.png');
            return require('../../assets/images/3DCCHEF.png');
          })()}
          style={[
            styles.resultAvatar,
            (String(item.userType || '').toUpperCase() === 'ESTABELECIMENTO' || String(item.userType || '').toUpperCase() === 'ESTABLISHMENT') && styles.estabAvatarAdjust,
            (String(item.userType || '').toUpperCase() === 'CONTRATANTE' || String(item.userType || '').toUpperCase() === 'CONTRACTOR' || String(item.userType || '').toUpperCase() === 'HIRER') && styles.contractorAvatarAdjust,
          ]}
          resizeMode="cover"
        />
      )}
      <View style={styles.resultInfo}>
        <Text style={styles.resultName} numberOfLines={1}>
          {resolveDisplayName(item) || item.name}
        </Text>
        <View style={styles.resultMetaRow}>
          {item.userType ? (
            <View style={styles.resultChip}>
              <Text style={styles.resultChipText}>{formatUserType(item.userType)}</Text>
            </View>
          ) : null}
          {item.city ? (
            <View style={styles.resultCity}>
              <Ionicons name="location-outline" size={14} color="#B0B0B0" style={{ marginRight: 2 }} />
              <Text style={styles.resultMetaText} numberOfLines={1}>
                {item.city}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );

  const renderSkeletonItem = (index: number) => (
    <View key={`skeleton-${index}`} style={styles.resultCard}>
      {/* Avatar skeleton */}
      <View style={[styles.resultAvatar, styles.skeletonBox]} />
      <View style={styles.resultInfo}>
        {/* Nome skeleton */}
        <View style={[styles.skeletonLine, { width: index === 0 ? '60%' : index === 1 ? '75%' : '55%', height: 16, marginBottom: 6 }]} />
        {/* Meta row skeleton */}
        <View style={styles.resultMetaRow}>
          <View style={[styles.skeletonLine, { width: 60, height: 18, borderRadius: 999 }]} />
          <View style={[styles.skeletonLine, { width: 80, height: 12, marginLeft: 6 }]} />
        </View>
      </View>
    </View>
  );

  const shouldShowResults = results.length > 0;

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <View
            style={[
              styles.searchBar,
              { borderColor: isFocused ? '#FFFFFF' : '#2E2E2E' },
            ]}
          >
            <Ionicons name="search" size={20} color="#B0B0B0" style={{ marginRight: 8 }} />
            <TextInput
              style={styles.searchInput}
              placeholder="Pesquise por chefs, contratantes e estabelecimentos"
              placeholderTextColor="#8A8A8A"
              selectionColor="#FFFFFF"
              cursorColor="#FFFFFF"
              value={query}
              onChangeText={setQuery}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              onSubmitEditing={handleSubmitEditing}
              returnKeyType="search"
              autoCapitalize="none"
              autoCorrect={false}
            />
            {query.length > 0 && (
              <Pressable onPress={() => setQuery('')} accessibilityLabel="Limpar busca">
                <Ionicons name="close-circle" size={20} color="#B0B0B0" />
              </Pressable>
            )}
          </View>
        </View>

        <View style={styles.content}>
          {shouldShowResults && (
            <Text style={styles.resultsCount}>
              {results.length} {results.length === 1 ? 'resultado' : 'resultados'}
            </Text>
          )}
          
          {status === 'loading' && (
            <Animated.View style={[styles.skeletonContainer, { opacity: skeletonOpacity }]}>
              {[0, 1, 2, 3].map(renderSkeletonItem)}
            </Animated.View>
          )}
          
          {shouldShowResults ? (
            <Animated.View style={{ flex: 1, opacity: resultsOpacity }}>
              <FlatList
                data={results}
                keyExtractor={item => String(item.id)}
                renderItem={renderResultItem}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.resultsList}
                ItemSeparatorComponent={() => <View style={styles.resultDivider} />}
              />
            </Animated.View>
          ) : status !== 'loading' ? (
            <View style={styles.stateContainer}>
              <Text style={styles.stateTitle}>{emptyState.title}</Text>
              <Text style={styles.stateDescription}>{emptyState.description}</Text>
            </View>
          ) : null}
        </View>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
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
  header: {
    marginTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#262626',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
  },
  resultsList: {
    // Espaço extra para não cortar último usuário atrás da tab bar
    paddingBottom: 140,
  },
  resultsCount: {
    color: '#B0B0B0',
    fontSize: 13,
    paddingTop: 4,
    paddingBottom: 12,
    textAlign: 'center',
  },
  stateContainer: {
    paddingHorizontal: 24,
    paddingTop: 16,
    gap: 8,
    alignItems: 'center',
  },
  stateTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  stateDescription: {
    color: '#9E9E9E',
    fontSize: 14,
    textAlign: 'center',
  },
  resultCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#262626',
    borderRadius: 14,
    padding: 12,
  },
  resultAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 12,
    backgroundColor: '#1E1E1E',
    overflow: 'hidden',
  },
  resultAvatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultInfo: {
    flex: 1,
  },
  resultName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  resultMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
    marginLeft: -8,
  },
  resultChip: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    backgroundColor: '#3A3A3A',
    borderRadius: 999,
    marginLeft: 8,
  },
  resultChipText: {
    color: '#CCCCCC',
    fontSize: 12,
    fontWeight: '400',
  },
  resultCity: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: '75%',
  },
  resultMetaText: {
    color: '#B0B0B0',
    fontSize: 12,
  },
  resultInterest: {
    color: '#9E9E9E',
    fontSize: 13,
    marginTop: 2,
  },
  resultDivider: {
    height: 12,
  },
  skeletonContainer: {
    paddingTop: 8,
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  skeletonBox: {
    backgroundColor: '#3A3A3A',
  },
  skeletonLine: {
    backgroundColor: '#3A3A3A',
    borderRadius: 4,
  },
});
