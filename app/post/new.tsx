import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
    Alert,
    Easing,
    Image,
    Keyboard,
    Animated as RNAnimated,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    TouchableWithoutFeedback,
    View,
} from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../services/api';

const ROLE_OPTIONS = [
  { label: 'Cozinheiro', value: 'COZINHEIRO' },
  { label: 'Auxiliar', value: 'AUXILIAR' },
  { label: 'Chef', value: 'CHEF' },
  { label: 'Confeiteiro', value: 'CONFEITEIRO' },
  { label: 'Garçom', value: 'GARCOM' },
  { label: 'Outros', value: 'OUTROS' },
];

const INTEREST_OPTIONS = [
  { label: 'Freelancer', value: 'FREELANCE' },
  { label: 'Contrato', value: 'CONTRATO' },
  { label: 'Ambos', value: 'AMBOS' },
];

export default function NewPostScreen() {
  const { isGuest, user } = useAuth();
  const [caption, setCaption] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [baseTagsPayload, setBaseTagsPayload] = useState<string[]>([]);
  const [selectedRoleTags, setSelectedRoleTags] = useState<Set<string>>(new Set());
  const [selectedInterestTag, setSelectedInterestTag] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [userType, setUserType] = useState<'chef' | 'contratante' | 'estabelecimento'>('chef');
  // Animação verificação tags
  const verificationAnim = useRef(new RNAnimated.Value(0)).current;
  const [showVerification, setShowVerification] = useState(false);
  const [hasTagInteraction, setHasTagInteraction] = useState(false);
  // Animação contador da legenda
  const captionCounterOpacity = useRef(new RNAnimated.Value(0)).current;
  const router = useRouter();
  const canUseSpecialTags = useMemo(() => userType !== 'chef', [userType]);

  if (isGuest) {
    return (
      <View style={{ flex: 1, backgroundColor: '#1E1E1E', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 }}>
        <Text style={{ color: '#fff', fontSize: 16, marginBottom: 16, textAlign: 'center' }}>
          Faça login para criar uma nova publicação.
        </Text>
        <View style={{ flexDirection: 'row' }}>
          <TouchableOpacity onPress={() => router.replace('/login')} style={{ backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8, marginRight: 12 }}>
            <Text style={{ color: '#111', fontWeight: '700' }}>Ir para login</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.replace('/(tabs)/home')} style={{ borderColor: '#fff', borderWidth: 1, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8 }}>
            <Text style={{ color: '#fff', fontWeight: '700' }}>Voltar ao feed</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  useEffect(() => {
    let isMounted = true;

    const normalizeUserType = (
      value?: string | null
    ): 'chef' | 'contratante' | 'estabelecimento' => {
      if (!value) return 'chef';
      const normalized = String(value).trim().toLowerCase();
      if (normalized === 'contratante') return 'contratante';
      if (normalized === 'estabelecimento' || normalized === 'establishment') {
        return 'estabelecimento';
      }
      return 'chef';
    };

    const loadUserInfo = async () => {
      if (user?.id) {
        if (isMounted) {
          setUserId(String(user.id));
          setUserType(normalizeUserType(user.userType));
        }
        return;
      }

      const id = await AsyncStorage.getItem('userId');
      const type = await AsyncStorage.getItem('userType');
      if (!id) {
        Alert.alert('Erro', 'Você precisa estar logado para postar.');
        return;
      }
      if (isMounted) {
        setUserId(id);
        setUserType(normalizeUserType(type));
      }
    };
    loadUserInfo();

    return () => {
      isMounted = false;
    };
  }, [user]);

  useEffect(() => {
    if (!canUseSpecialTags) return;
    const normalizedRole = user?.role ? String(user.role).trim().toUpperCase() : null;
    const normalizedInterest = user?.interest ? String(user.interest).trim().toUpperCase() : null;
    if (normalizedRole && ROLE_OPTIONS.some(option => option.value === normalizedRole)) {
      setSelectedRoleTags(new Set([normalizedRole]));
    }
    if (normalizedInterest && INTEREST_OPTIONS.some(option => option.value === normalizedInterest)) {
      setSelectedInterestTag(normalizedInterest);
    }
  }, [canUseSpecialTags, user?.role, user?.interest]);

  useEffect(() => {
    if (!canUseSpecialTags) {
      setSelectedRoleTags(new Set());
      setSelectedInterestTag(null);
    }
  }, [canUseSpecialTags]);

  useEffect(() => {
    if (!canUseSpecialTags) {
      setBaseTagsPayload([]);
      return;
    }
    const roleLabels = ROLE_OPTIONS.filter(option => selectedRoleTags.has(option.value)).map(option => option.label);
    const interestLabel = INTEREST_OPTIONS.find(option => option.value === selectedInterestTag)?.label;
    const assembled = [...roleLabels];
    if (interestLabel) assembled.push(interestLabel);
    setBaseTagsPayload(assembled);
  }, [canUseSpecialTags, selectedInterestTag, selectedRoleTags]);

  const handleToggleRole = (value: string) => {
    setSelectedRoleTags(prev => {
      const next = new Set(prev);
      if (next.has(value)) {
        next.delete(value);
        setHasTagInteraction(true);
        return next;
      }
      next.clear();
      next.add(value);
      setHasTagInteraction(true);
      return next;
    });
  };

  const handleToggleInterest = (value: string) => {
    setSelectedInterestTag(current => {
      const next = current === value ? null : value;
      setHasTagInteraction(true);
      return next;
    });
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 1,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setImage(result.assets[0].uri);
    }
  };

  const handlePost = async () => {
    const resolvedUserId = userId ?? (user?.id ? String(user.id) : null);
    if (!resolvedUserId) {
      Alert.alert('Erro', 'Usuário não identificado.');
      return;
    }

    const formData = new FormData();
    formData.append('userId', resolvedUserId);
    formData.append('caption', caption);

    if (image) {
      const filename = image.split('/').pop() || 'image.jpg';
      const match = /\.(\w+)$/.exec(filename);
      const type = match ? `image/${match[1]}` : `image/jpeg`;

      formData.append('image', {
        uri: image,
        name: filename,
        type,
      } as any);
    }

    if (canUseSpecialTags) {
      formData.append('tags', JSON.stringify(baseTagsPayload));
      const roleTagValue = Array.from(selectedRoleTags)[0];
      if (roleTagValue) {
        formData.append('roleTag', roleTagValue);
      }
      if (selectedInterestTag) {
        formData.append('interestTag', selectedInterestTag);
      }
    }

    try {
      await api.post('/posts', formData);

      setCaption('');
      setImage(null);
      setBaseTagsPayload([]);
      setSelectedRoleTags(new Set());
      setSelectedInterestTag(null);
      router.replace('/(tabs)/home?refresh=1');
    } catch (error) {
      // Erro silencioso ao postar
      Alert.alert('Erro', 'Erro ao publicar.');
    }
  };

  const handleCancel = () => {
    setCaption('');
    setImage(null);
    setBaseTagsPayload([]);
    setSelectedRoleTags(new Set());
    setSelectedInterestTag(null);
    router.replace('/(tabs)/home'); 
  };

  const maxCaptionLength = 200;
  const captionLength = caption.length;
  const isCaptionLimit = captionLength > maxCaptionLength;
  const hasRole = selectedRoleTags.size > 0;
  const hasInterest = Boolean(selectedInterestTag);
  const isPartialTagSelection = canUseSpecialTags && (hasRole !== hasInterest); // exige 2 ou nenhuma
  const isPostDisabled = isCaptionLimit || (caption.trim().length === 0 && !image) || isPartialTagSelection;
  
  useEffect(() => {
    Keyboard.dismiss();
  }, []);

  // Animação do contador da legenda (fade in/out quando começa ou para de digitar)
  useEffect(() => {
    const shouldShow = captionLength > 0;
    RNAnimated.timing(captionCounterOpacity, {
      toValue: shouldShow ? 1 : 0,
      duration: 200,
      useNativeDriver: true,
      easing: Easing.inOut(Easing.ease),
    }).start();
  }, [captionLength, captionCounterOpacity]);

  // Efeito animação verificação (similar ao perfil)
  useEffect(() => {
    const anySelected = selectedRoleTags.size > 0 || Boolean(selectedInterestTag);
    const shouldBeVisible = anySelected && hasTagInteraction;
    if (shouldBeVisible) {
      if (!showVerification) {
        setShowVerification(true);
        verificationAnim.setValue(0);
      }
      RNAnimated.timing(verificationAnim, {
        toValue: 1,
        duration: 260,
        useNativeDriver: true,
        easing: Easing.out(Easing.ease),
      }).start();
    } else if (showVerification) {
      RNAnimated.timing(verificationAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
        easing: Easing.in(Easing.ease),
      }).start(() => setShowVerification(false));
    }
  }, [selectedRoleTags, selectedInterestTag, hasTagInteraction, showVerification, verificationAnim]);

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <View style={styles.container}>
        <View style={styles.headerBox}>
          <Text style={styles.title}>Nova publicação</Text>
          <View style={styles.headerActions}>
            <TouchableOpacity style={[styles.headerButton, styles.cancelButton]} onPress={handleCancel}>
              <Text style={[styles.headerButtonText, { color: '#fff' }]}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.headerButton, styles.postButton, isPostDisabled && { opacity: 0.5 }]}
              onPress={handlePost}
              disabled={isPostDisabled}
            >
              <Text style={[styles.headerButtonText, { color: '#111' }]}>Postar</Text>
            </TouchableOpacity>
          </View>
        </View>
        {/* Espaço para o resto do conteúdo */}
        {canUseSpecialTags ? (
          <ScrollView
            style={styles.contentScroll}
            contentContainerStyle={styles.contentScrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.contentBox}>
              <View style={{ position: 'relative' }}>
                <TextInput
                  placeholder="Adicione uma legenda..."
                  placeholderTextColor="#999"
                  value={caption}
                  onChangeText={text => setCaption(text.slice(0, maxCaptionLength))}
                  multiline
                  style={styles.input}
                  maxLength={maxCaptionLength}
                  autoFocus={false}
                />
                <RNAnimated.Text
                  style={[
                    styles.captionCounter,
                    {
                      opacity: captionCounterOpacity,
                      color: captionLength >= maxCaptionLength ? '#E76F51' : '#aaa',
                    },
                  ]}
                >
                  {captionLength}/{maxCaptionLength}
                </RNAnimated.Text>
              </View>
              <TouchableOpacity style={styles.imageBox} onPress={pickImage}>
                {image ? (
                  <Image source={{ uri: image }} style={styles.image} resizeMode="cover" />
                ) : (
                  <Text style={styles.plus}>+</Text>
                )}
              </TouchableOpacity>
              <View style={styles.tagsPanel}>
                <View style={styles.unifiedTagsGrid}>
                  {ROLE_OPTIONS.map(option => {
                    const selected = selectedRoleTags.has(option.value);
                    return (
                      <View key={option.value} style={styles.unifiedTagCol}>
                        <TouchableOpacity
                          style={[styles.unifiedTag, selected && styles.unifiedTagSelected]}
                          onPress={() => handleToggleRole(option.value)}
                        >
                          <Text
                            numberOfLines={1}
                            ellipsizeMode="tail"
                            style={[styles.unifiedTagText, selected && styles.unifiedTagTextSelected]}
                          >
                            {option.label}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                  {INTEREST_OPTIONS.map(option => {
                    const selected = selectedInterestTag === option.value;
                    return (
                      <View key={option.value} style={styles.unifiedTagCol}>
                        <TouchableOpacity
                          style={[styles.unifiedTag, selected && styles.unifiedTagServiceSelected]}
                          onPress={() => handleToggleInterest(option.value)}
                        >
                          <Text
                            numberOfLines={1}
                            ellipsizeMode="tail"
                            style={[styles.unifiedTagText, selected && styles.unifiedTagTextServiceSelected]}
                          >
                            {option.label}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                </View>

                {showVerification && hasTagInteraction && (
                  <RNAnimated.View
                    style={{
                      opacity: verificationAnim,
                      transform: [
                        { scale: verificationAnim.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) },
                      ],
                      marginTop: -6,
                    }}
                  >
                    <Text style={styles.tagsHelpText}>
                      Cargo: {selectedRoleTags.size > 0 ? '1/1' : '0/0'} {'\u2022'} Interesse: {selectedInterestTag ? '1/1' : '0/0'}
                    </Text>
                  </RNAnimated.View>
                )}
              </View>
            </View>
          </ScrollView>
        ) : (
          <View style={styles.contentBox}>
            <View style={{ position: 'relative' }}>
              <TextInput
                placeholder="Adicione uma legenda..."
                placeholderTextColor="#999"
                value={caption}
                onChangeText={text => setCaption(text.slice(0, maxCaptionLength))}
                multiline
                style={styles.input}
                maxLength={maxCaptionLength}
                autoFocus={false}
              />
              <RNAnimated.Text
                style={[
                  styles.captionCounter,
                  {
                    opacity: captionCounterOpacity,
                    color: captionLength >= maxCaptionLength ? '#E76F51' : '#aaa',
                  },
                ]}
              >
                {captionLength}/{maxCaptionLength}
              </RNAnimated.Text>
            </View>
            <TouchableOpacity style={styles.imageBox} onPress={pickImage}>
              {image ? (
                <Image source={{ uri: image }} style={styles.image} resizeMode="cover" />
              ) : (
                <Text style={styles.plus}>+</Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </View>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1E1E1E', padding: 0 },
  headerBox: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingTop: 80,
    paddingBottom: 0, 
    backgroundColor: 'transparent',
    position: 'relative',
  },
  headerActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: -30,
    paddingHorizontal: 16,
    zIndex: 2,
  },
  headerButton: {
    paddingVertical: 6,
    paddingHorizontal: 18,
    borderRadius: 6,
    minWidth: 80,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: 'transparent',
  },
  postButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#fff',
    borderRadius: 26,
    marginRight: 8,
  },
  headerButtonText: {
    fontWeight: 'bold',
    fontSize: 15,
  },
  title: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 30,
  },
  contentBox: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 0,
    justifyContent: 'flex-start',
    paddingBottom: 0, 
  },
  contentScroll: {
    flex: 1,
  },
  contentScrollContent: {
    paddingBottom: 24,
  },
  input: {
    backgroundColor: '#2A2A2A',
    color: '#fff',
    padding: 12,
    paddingTop: 12,
    borderRadius: 10,
    minHeight: 140, 
    textAlignVertical: 'top',
    marginTop: 48,
    paddingLeft: 12,
  },
  imageBox: {
    backgroundColor: 'rgba(42,42,42,0.3)',
    marginTop: 20,
    flex: 1,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 200,
    width: '100%',
    overflow: 'hidden',
    marginBottom: 12, 
  },
  plus: { 
    fontSize: 80, 
    color: '#fff',
    textAlign: 'center',
    textAlignVertical: 'center',
  },
  image: { width: '100%', height: '100%', borderRadius: 10 },
  subtitle: { color: '#fff', marginBottom: 8 },
  captionCounter: {
    position: 'absolute',
    right: 10,
    bottom: 8,
    fontSize: 11,
    color: '#aaa',
    opacity: 0.7,
    letterSpacing: 0.5,
  },
  tagsPanel: {
    marginTop: 8,
    paddingVertical: 18,
    paddingHorizontal: 8,
    borderRadius: 16,
    gap: 12,
  },
  unifiedTagsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    paddingHorizontal: 4,
  },
  unifiedTagCol: {
    width: '33.3333%',
    maxWidth: '33.3333%',
    flexGrow: 0,
    flexShrink: 0,
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  unifiedTag: {
    backgroundColor: '#4a4a4a',
    borderRadius: 16,
    width: 92,
    flexBasis: 92,
    height: 34,
    paddingHorizontal: 4,
    paddingVertical: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    overflow: 'hidden',
  },
  unifiedTagSelected: {
    backgroundColor: '#E76F51',
  },
  unifiedTagServiceSelected: {
    backgroundColor: '#FFFFFF',
  },
  unifiedTagText: {
    color: '#dcdcdc',
    fontWeight: '600',
    fontSize: 13,
    textAlign: 'center',
  },
  unifiedTagTextSelected: {
    color: '#fff',
    fontSize: 13,
  },
  unifiedTagTextServiceSelected: {
    color: '#111',
    fontSize: 13,
  },
  tagsHelpText: {
    color: 'rgba(245,245,245,0.5)',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 0,
  },
  tagCounterWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  tagCounterText: {
    color: 'rgba(245,245,245,0.7)',
    fontSize: 13,
  },
});
