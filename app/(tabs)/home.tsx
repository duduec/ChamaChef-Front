// Mostra o aviso de redirecionamento para Vagas apenas uma vez por sessão do app
let hasShownFireRedirectInfoSession = false;
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Animated,
  DeviceEventEmitter,
  Dimensions,
  Easing,
  Image,
  Keyboard,
  Modal,
  PanResponder,
  Platform,
  Animated as RNAnimated,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { ThemedRefreshControl } from '../../components/ThemedRefreshControl';
import { useAuth } from '../../contexts/AuthContext';
import { api, apiBaseUrl } from '../../services/api';
import PlansScreen from '../plans';
import SettingsScreen from '../settings';
import ChangePasswordFromSettingsScreen from '../settings/change-password';
import DeleteAccountScreen from '../settings/delete-account';
import SupportScreen from '../settings/support';
import VagasScreen from '../vagas';
//const { isGuest, user }: any = useAuth();

// Tipagem mínima local para os posts usados na Home
type PostAuthor = {
  id?: string | number | null;
  name?: string | null;
  establishmentName?: string | null;
  profilePicture?: string | null;
  coverPicture?: string | null;
  city?: string | null;
  userType?: string | null;
  role?: string | null;
  interest?: string | null;
};

type Post = {
  id: string;
  userId?: string | number | null;
  imageUrl?: string | null;
  caption?: string | null;
  tags?: string[] | null;
  createdAt: string;
  user?: PostAuthor | null;
};

type Comment = {
  id: string;
  userName: string;
  text: string;
  createdAt: string;
  userProfilePicture?: string | null;
  userType?: string | null;
};

const ROLE_TAG_LABELS: Record<string, string> = {
  COZINHEIRO: 'Cozinheiro',
  AUXILIAR: 'Auxiliar',
  CHEF: 'Chef',
  CONFEITEIRO: 'Confeiteiro',
  GARCOM: 'Garçom',
  OUTROS: 'Outros',
};

const INTEREST_TAG_LABELS: Record<string, string> = {
  FREELANCE: 'Freelancer',
  CONTRATO: 'Emprego Fixo',
  AMBOS: 'Ambos',
};

// Função para remover caracteres invisíveis e espaços especiais
const cleanInvisibleChars = (text: string | null | undefined): string => {
  if (!text) return '';
  return text
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, '')
    .replace(/[\u00A0]/g, ' ')
    .trim();
};

const resolveDisplayName = (user?: { name?: string | null; establishmentName?: string | null; userType?: string | null } | null) => {
  const normalizedType = String(user?.userType || '').toUpperCase();
  if ((normalizedType === 'ESTABELECIMENTO' || normalizedType === 'ESTABLISHMENT') && user?.establishmentName?.trim()) {
    return user.establishmentName.trim();
  }
  return (user?.name || '').trim();
};

export default function HomeScreen() {
  const { isGuest, user }: any = useAuth(); 
  const router = useRouter();
  const navigation = useNavigation();
  const params = useLocalSearchParams();
  const [posts, setPosts] = useState<Post[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [menuAnim] = useState(new RNAnimated.Value(0)); 
  const iconProgress = React.useRef(new RNAnimated.Value(0)).current; // controla estado do ícone (hamburger -> bolinhas)
  const [modalAnim] = useState(new RNAnimated.Value(0)); 
  const [notifModalAnim] = useState(new RNAnimated.Value(0)); 
  const [notificationModalAnim] = useState(new RNAnimated.Value(0)); 
  const scrollRef = React.useRef<ScrollView>(null);
  const [menuActive, setMenuActive] = useState(false);
  const [showNotifModal, setShowNotifModal] = useState(false);
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [showCommentsModal, setShowCommentsModal] = useState(false);
  const notifBadaloAnim = React.useRef(new RNAnimated.Value(0)).current;
  const notifShakeAnim = React.useRef(new RNAnimated.Value(0)).current;
  const [bellColor, setBellColor] = useState('#fff');
  const [showModal, setShowModal] = useState(false);
  const [showPlansModal, setShowPlansModal] = useState(false);
  const [showVagasModal, setShowVagasModal] = useState(false);
  const [showFireRedirectInfo, setShowFireRedirectInfo] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [plansModalAnim] = useState(new RNAnimated.Value(0));
  const [vagasModalAnim] = useState(new RNAnimated.Value(0));
  const [settingsModalAnim] = useState(new RNAnimated.Value(0));
  // Modal para exigir tags (cargo e interesse) antes de usar o fogo
  const [showTagsRequirementModal, setShowTagsRequirementModal] = useState(false);
  const [missingTagsHint, setMissingTagsHint] = useState<string | null>(null);
  // Overlays internos de configurações
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [showDeleteAccountModal, setShowDeleteAccountModal] = useState(false);
  const [changePasswordModalAnim] = useState(new RNAnimated.Value(0));
  const [supportModalAnim] = useState(new RNAnimated.Value(0));
  const [deleteAccountModalAnim] = useState(new RNAnimated.Value(0));
  const lastHomeTapTime = React.useRef(0);
  const homeIconScale = React.useRef(new RNAnimated.Value(1)).current;

  // Listener para scroll ao topo quando clicar no ícone da casa já focado
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('homeScrollToTop', () => {
      const now = Date.now();
      const isDoubleTap = now - lastHomeTapTime.current < 400;
      lastHomeTapTime.current = now;

      // Feedback visual: pulso no ícone
      RNAnimated.sequence([
        RNAnimated.timing(homeIconScale, {
          toValue: 0.85,
          duration: 80,
          useNativeDriver: true,
        }),
        RNAnimated.timing(homeIconScale, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start();

      // Scroll: rápido se duplo toque, suave se único
      scrollRef.current?.scrollTo({ y: 0, animated: !isDoubleTap });
    });
    return () => sub.remove();
  }, []);

  // Gesto: swipe da esquerda para fechar apenas o overlay visível (sem voltar ao login)
  const closeTopOverlay = useCallback(() => {
    if (showChangePasswordModal) {
      RNAnimated.timing(changePasswordModalAnim, {
        toValue: 0,
        duration: 350,
        useNativeDriver: true,
        easing: Easing.in(Easing.ease),
      }).start(() => setShowChangePasswordModal(false));
      return;
    }
    if (showSupportModal) {
      RNAnimated.timing(supportModalAnim, {
        toValue: 0,
        duration: 350,
        useNativeDriver: true,
        easing: Easing.in(Easing.ease),
      }).start(() => setShowSupportModal(false));
      return;
    }
    if (showDeleteAccountModal) {
      RNAnimated.timing(deleteAccountModalAnim, {
        toValue: 0,
        duration: 350,
        useNativeDriver: true,
        easing: Easing.in(Easing.ease),
      }).start(() => setShowDeleteAccountModal(false));
      return;
    }
    if (showSettingsModal) {
      DeviceEventEmitter.emit('overlayActiveChanged', false);
      RNAnimated.timing(settingsModalAnim, {
        toValue: 0,
        duration: 350,
        useNativeDriver: true,
        easing: Easing.in(Easing.ease),
      }).start(() => setShowSettingsModal(false));
      return;
    }
    if (showPlansModal) {
      DeviceEventEmitter.emit('overlayActiveChanged', false);
      RNAnimated.timing(plansModalAnim, {
        toValue: 0,
        duration: 350,
        useNativeDriver: true,
        easing: Easing.in(Easing.ease),
      }).start(() => setShowPlansModal(false));
      return;
    }
    if (showVagasModal) {
      DeviceEventEmitter.emit('overlayActiveChanged', false);
      RNAnimated.timing(vagasModalAnim, {
        toValue: 0,
        duration: 350,
        useNativeDriver: true,
        easing: Easing.in(Easing.ease),
      }).start(() => setShowVagasModal(false));
      return;
    }
    // Outros modais (comentários/notifications) não são afetados por este gesto.
  }, [
    showChangePasswordModal,
    showSupportModal,
    showDeleteAccountModal,
    showSettingsModal,
    showPlansModal,
    showVagasModal,
    changePasswordModalAnim,
    supportModalAnim,
    deleteAccountModalAnim,
    settingsModalAnim,
    plansModalAnim,
    vagasModalAnim,
  ]);

  const edgeSwipeResponder = React.useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (evt, gesture) => {
        // inicia na borda esquerda, movimento horizontal predominante à direita
        const startX = (evt as any).nativeEvent?.pageX ?? 1000;
        return startX <= 24 && gesture.dx > 10 && Math.abs(gesture.dy) < 12;
      },
      onPanResponderRelease: (_evt, gesture) => {
        if (gesture.dx > 60) {
          closeTopOverlay();
        }
      },
    })
  ).current;
  const [loading, setLoading] = useState(false);
  const [userLikes, setUserLikes] = useState<{ [postId: string]: boolean }>({});
  const [likeCounts, setLikeCounts] = useState<{ [postId: string]: number }>({});
  const [likeAnims, setLikeAnims] = useState<{ [postId: string]: Animated.Value }>({});
  const [userFires, setUserFires] = useState<{ [postId: string]: boolean }>({});
  const [fireCounts, setFireCounts] = useState<{ [postId: string]: number }>({});
  const [fireAnims, setFireAnims] = useState<{ [postId: string]: Animated.Value }>({});
  const [likeCountAnims, setLikeCountAnims] = useState<{ [postId: string]: Animated.Value }>({});
  const [likeCountWidthAnims, setLikeCountWidthAnims] = useState<{ [postId: string]: Animated.Value }>({});
  const [floatingHearts, setFloatingHearts] = useState<{ [postId: string]: { id: number; anim: Animated.Value }[] }>({});
  const [commentsModalAnim] = useState(new RNAnimated.Value(0));
  const [currentCommentsPostId, setCurrentCommentsPostId] = useState<string | null>(null);
  const commentsDragY = React.useRef(new RNAnimated.Value(0)).current;
  const sendBtnAnim = React.useRef(new RNAnimated.Value(0)).current;
  const kbHeightAnim = React.useRef(new RNAnimated.Value(0)).current;
  const inputMarginAnim = React.useRef(new RNAnimated.Value(20)).current;
  const [kbHeight, setKbHeight] = useState(0);
  const { height: SCREEN_HEIGHT } = Dimensions.get('window');
  const SHEET_HEIGHT = Math.round(SCREEN_HEIGHT * 0.7);
  const [commentText, setCommentText] = useState('');
  const [commentsByPost, setCommentsByPost] = useState<{ [postId: string]: Comment[] }>({});
  const [commentCounts, setCommentCounts] = useState<{ [postId: string]: number }>({});
  const [commentsLoadingByPost, setCommentsLoadingByPost] = useState<{ [postId: string]: boolean }>({});
  const [commentsErrorByPost, setCommentsErrorByPost] = useState<{ [postId: string]: string | null }>({});
  const [commentsOpacity] = useState(new RNAnimated.Value(1));
  const [skeletonOpacity] = useState(new RNAnimated.Value(1));
  const [userId, setUserId] = useState<string | null>(null);
  // Removido ícone custom de refresh branco (utiliza apenas RefreshControl nativo)

  useEffect(() => {
    const loadUserId = async () => {
      const id = await AsyncStorage.getItem('userId');
      setUserId(id);
    };
    loadUserId();
  }, []);

  // Controle manual: emissão feita nos handlers de abrir/fechar para evitar atraso no retorno.

  const getUserId = (): string => (userId || '') as string;

  const isNavigating = React.useRef(false);

  const goToUserProfile = useCallback(
    (author?: (PostAuthor & { userId?: string | number | null }) | null) => {
      if (isNavigating.current) return;
      const authorId = author?.id ?? author?.userId ?? null;
      if (!authorId) return;
      
      isNavigating.current = true;
      const params: { id: string; name?: string; establishmentName?: string; profilePicture?: string; coverPicture?: string; city?: string; userType?: string; role?: string; interest?: string } = { 
        id: String(authorId) 
      };
      const resolvedName = resolveDisplayName(author ?? undefined) || author?.name || undefined;
      if (resolvedName) params.name = resolvedName;
      if ((author as any)?.establishmentName) params.establishmentName = (author as any).establishmentName;
      if (author?.profilePicture) params.profilePicture = author.profilePicture;
      if (author?.coverPicture) params.coverPicture = author.coverPicture;
      if (author?.city) params.city = author.city;
      if (author?.userType) params.userType = author.userType;
      if (author?.role) params.role = author.role;
      if (author?.interest) params.interest = author.interest;
      router.push({ pathname: '/user/[id]', params });
      
      // Reset após navegação (delay para garantir que a transição iniciou)
      setTimeout(() => {
        isNavigating.current = false;
      }, 500);
    },
    [router]
  );

  const commentsPanResponder = React.useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_evt, gesture) => gesture.dy > 4,
      onPanResponderMove: (_evt, gesture) => {
        if (gesture.dy > 0) {
          commentsDragY.setValue(gesture.dy);
        }
      },
    })
  ).current;

  // Anima o botão de enviar (aparecer/sumir)
  useEffect(() => {
    const visible = commentText.trim().length > 0;
    RNAnimated.timing(sendBtnAnim, {
      toValue: visible ? 1 : 0,
      duration: 180,
      useNativeDriver: true,
      easing: Easing.out(Easing.ease),
    }).start();
  }, [commentText]);

  // Teclado: atualiza height diretamente (sem animação manual para sincronizar perfeitamente)
  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardWillShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardWillHide';
    const onShow = (e: any) => {
      const height = e?.endCoordinates?.height ?? 0;
      kbHeightAnim.setValue(height);
      setKbHeight(height);
      inputMarginAnim.setValue(0);
    };
    const onHide = () => {
      kbHeightAnim.setValue(0);
      setKbHeight(0);
      inputMarginAnim.setValue(20);
    };
    const subShow = Keyboard.addListener(showEvent as any, onShow);
    const subHide = Keyboard.addListener(hideEvent as any, onHide);
    return () => {
      subShow?.remove?.();
      subHide?.remove?.();
    };
  }, []);

  const fetchPosts = useCallback(async () => {
    const currentUserId = userId || await AsyncStorage.getItem('userId');
    if (!currentUserId) return;

    setLoading(true);
    try {
      const response = await api.get('/posts');
      let postsData = response.data;
      
      //
      
      // Se os posts não têm userType, buscar dados completos do usuário para cada post
      const postsNeedingUserData = postsData.filter((p: any) => p.user && !p.user.userType);
      if (postsNeedingUserData.length > 0) {
        
        const userDataPromises = postsNeedingUserData.map((p: any) => {
          const userId = p.user?.id || p.userId;
          return userId ? api.get(`/users/${userId}`).catch(() => null) : Promise.resolve(null);
        });
        
        const userDataResults = await Promise.all(userDataPromises);
        
        // Atualizar posts com os dados completos do usuário
        postsData = postsData.map((p: any) => {
          if (p.user && !p.user.userType) {
            const userDataIndex = postsNeedingUserData.findIndex((pn: any) => pn.id === p.id);
            const userData = userDataResults[userDataIndex];
            if (userData && userData.data) {
              
              return {
                ...p,
                user: {
                  ...p.user,
                  userType: userData.data.userType,
                  interest: userData.data.interest,
                  role: userData.data.role,
                }
              };
            }
          }
          return p;
        });
      }
      
      setPosts(postsData);

      // Parallel fetch of engagement and comments
      const engagementPromises = postsData.map((p: any) =>
        api.get(`/posts/${p.id}/engagement`, { params: { userId: currentUserId } })
      );
      const commentsPromises = postsData.map((p: any) => api.get(`/posts/${p.id}/comments`));

      const [engagementResults, commentsResults] = await Promise.all([
        Promise.allSettled(engagementPromises),
        Promise.allSettled(commentsPromises),
      ]);

      const _userLikes: Record<string, boolean> = {};
      const _likeCounts: Record<string, number> = {};
      const _userFires: Record<string, boolean> = {};
      const _fireCounts: Record<string, number> = {};
      const _likeCountAnims: Record<string, Animated.Value> = {};
      const _likeCountWidthAnims: Record<string, Animated.Value> = {};
      const _commentCounts: Record<string, number> = {};
      const _commentsByPost: Record<string, Comment[]> = {};

      engagementResults.forEach((r, i) => {
        const id = postsData[i].id;
        if (r.status === 'fulfilled' && r.value.data.success) {
          const { likes, flames, liked, flamed } = r.value.data;
          _userLikes[id] = liked;
          _likeCounts[id] = likes;
          _userFires[id] = flamed;
          _fireCounts[id] = flames;
          _likeCountAnims[id] = new Animated.Value(likes > 0 ? 1 : 0);
          const width = likes === 0 ? 0 : likes > 99 ? 32 : likes >= 10 ? 24 : 18;
          _likeCountWidthAnims[id] = new Animated.Value(width);
        } else {
          _userLikes[id] = false;
          _likeCounts[id] = 0;
          _userFires[id] = false;
          _fireCounts[id] = 0;
          _likeCountAnims[id] = new Animated.Value(0);
          _likeCountWidthAnims[id] = new Animated.Value(0);
        }
      });

      commentsResults.forEach((r, i) => {
        const id = postsData[i].id;
        try {
          if (r.status === 'fulfilled') {
            const raw = r.value.data;
            const arr = Array.isArray(raw)
              ? raw
              : Array.isArray(raw?.data)
                ? raw.data
                : [];
            if (Array.isArray(arr)) {
              const mapped: Comment[] = arr.map((c: any, idx: number) => ({
                id: String(c.id ?? idx),
                userName: resolveDisplayName(c.user) || 'Usuário',
                text: c.content ?? c.text ?? c.comment ?? c.body ?? c.message ?? '',
                createdAt: c.createdAt ?? new Date().toISOString(),
                userProfilePicture: c.user?.profilePicture ?? null,
                userType: c.user?.userType ?? null,
              }));
              _commentsByPost[id] = mapped;
              _commentCounts[id] = mapped.length;
            } else {
              _commentsByPost[id] = [];
              _commentCounts[id] = 0;
            }
          } else {
            _commentsByPost[id] = [];
            _commentCounts[id] = 0;
          }
        } catch (e: any) {
          _commentsByPost[id] = [];
          _commentCounts[id] = 0;
        }
      });

      setUserLikes(_userLikes);
      setLikeCounts(_likeCounts);
      setUserFires(_userFires);
      setFireCounts(_fireCounts);
      setLikeCountAnims(_likeCountAnims);
      setLikeCountWidthAnims(_likeCountWidthAnims);
      setCommentsByPost(_commentsByPost);
      setCommentCounts(_commentCounts);
    } catch (error: any) {
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, [userId]);

useEffect(() => {
  fetchPosts();
}, [userId]);

  // ✅ NÃO zere contadores; apenas garanta que existam chaves faltantes
useEffect(() => {
  setLikeCounts(prev => {
    const next = { ...prev };
    for (const p of posts) {
      if (!(p.id in next)) next[p.id] = 0; // só cria se não existir
    }
    return next;
  });
  setFireCounts(prev => {
    const next = { ...prev };
    for (const p of posts) {
      if (!(p.id in next)) next[p.id] = 0;
    }
    return next;
  });
}, [posts]);

  // ✅ Inicialize SOMENTE o que estiver faltando (não recrie objetos inteiros)
useEffect(() => {
  setLikeAnims(prev => {
    const next = { ...prev };
    for (const p of posts) if (!next[p.id]) next[p.id] = new Animated.Value(1);
    return next;
  });

  setFireAnims(prev => {
    const next = { ...prev };
    for (const p of posts) if (!next[p.id]) next[p.id] = new Animated.Value(1);
    return next;
  });

  setLikeCountAnims(prev => {
    const next = { ...prev };
    for (const p of posts) {
      if (!next[p.id]) {
        const initial = (likeCounts[p.id] ?? 0) > 0 ? 1 : 0;
        next[p.id] = new Animated.Value(initial);
      }
    }
    return next;
  });
  setLikeCountWidthAnims(prev => {
    const next = { ...prev };
    for (const p of posts) {
      if (!next[p.id]) {
        const countVal = likeCounts[p.id] ?? 0;
        const width = countVal === 0 ? 0 : countVal > 99 ? 32 : countVal >= 10 ? 24 : 18;
        next[p.id] = new Animated.Value(width);
      }
    }
    return next;
  });
  // observe que dependemos também de likeCounts para calcular as larguras iniciais
}, [posts, likeCounts]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    const minTime = new Promise(resolve => setTimeout(resolve, 1000));
    const fetchPromise = fetchPosts();
    
    try {
      await Promise.all([minTime, fetchPromise]);
    } finally {
      setRefreshing(false);
    }
  }, [fetchPosts]);

  // Ícone custom removido: animação não é mais necessária

  // Handlers para abrir modais de telas
  const handleOpenPlansModal = () => {
    handleCloseMenu();
    setTimeout(() => {
      DeviceEventEmitter.emit('overlayActiveChanged', true);
      setShowPlansModal(true);
      plansModalAnim.setValue(0);
      RNAnimated.timing(plansModalAnim, {
        toValue: 1,
        duration: 350,
        useNativeDriver: true,
        easing: Easing.out(Easing.ease),
      }).start();
    }, 200);
  };

  const handleOpenVagasModal = () => {
    handleCloseMenu();
    setTimeout(() => {
      DeviceEventEmitter.emit('overlayActiveChanged', true);
      setShowVagasModal(true);
      vagasModalAnim.setValue(0);
      RNAnimated.timing(vagasModalAnim, {
        toValue: 1,
        duration: 350,
        useNativeDriver: true,
        easing: Easing.out(Easing.ease),
      }).start();
    }, 200);
  };

  const handleOpenSettingsModal = () => {
    handleCloseMenu();
    setTimeout(() => {
      DeviceEventEmitter.emit('overlayActiveChanged', true);
      setShowSettingsModal(true);
      settingsModalAnim.setValue(0);
      RNAnimated.timing(settingsModalAnim, {
        toValue: 1,
        duration: 350,
        useNativeDriver: true,
        easing: Easing.out(Easing.ease),
      }).start();
    }, 200);
  };

  // Ao abrir o menu: anima modal, depois anima menu
  const handleMenuPress = () => {
    setShowModal(true);
    setMenuActive(true);
    // Entrada: somente animação do modal entrando da direita para a esquerda
    modalAnim.setValue(0);
    RNAnimated.timing(modalAnim, {
      toValue: 1,
      duration: 120,
      useNativeDriver: true,
      easing: Easing.out(Easing.cubic),
    }).start();
  };

  // Ao fechar: anima menu, depois anima modal
  const handleCloseMenu = () => {
    RNAnimated.timing(menuAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: false,
      easing: Easing.out(Easing.ease),
    }).start(() => {
      setTimeout(() => setMenuActive(false), 0);
      // Ícone permanece em bolinhas para evitar transformação ao abrir novamente
      RNAnimated.timing(modalAnim, {
        toValue: 0,
        duration: 350,
        useNativeDriver: true,
        easing: Easing.in(Easing.ease),
      }).start(() => {
        setShowModal(false);
      });
    });
  };

  // Não alterar o ícone do menu ao abrir/fechar; apenas animar a entrada do menu

  const handleOpenNotif = () => {
    setShowNotifModal(true);
    notifModalAnim.setValue(0);
    RNAnimated.timing(notifModalAnim, {
      toValue: 1,
      duration: 350,
      useNativeDriver: true,
      easing: Easing.out(Easing.ease),
    }).start();
  };

  const handleCloseNotif = () => {
    RNAnimated.timing(notifModalAnim, {
      toValue: 0,
      duration: 350,
      useNativeDriver: true,
      easing: Easing.in(Easing.ease),
    }).start(() => setShowNotifModal(false));
  };

  const shakeNotificationIcon = () => {
    notifShakeAnim.setValue(0);
    RNAnimated.sequence([
      RNAnimated.timing(notifShakeAnim, { toValue: 1, duration: 40, useNativeDriver: true }),
      RNAnimated.timing(notifShakeAnim, { toValue: -1, duration: 40, useNativeDriver: true }),
      RNAnimated.timing(notifShakeAnim, { toValue: 1, duration: 40, useNativeDriver: true }),
      RNAnimated.timing(notifShakeAnim, { toValue: 0, duration: 40, useNativeDriver: true }),
    ]).start();
  };

  // Componente customizado: sino Feather idêntico, animando só o badalo
  const BellAnimated = ({ size = 24, color = '#fff', badaloTranslateX = 0 }: { size?: number, color?: string, badaloTranslateX?: any }) => {
    const left = (size * 12) / 24 - 2;
    const top = (size * 20) / 24 - 2; 
    return (
      <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          {/* Corpo do sino Feather */}
          <Path d="M18 16v-5a6 6 0 10-12 0v5a2 2 0 01-2 2h16a2 2 0 01-2-2z" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          {/* Badalo fixo (invisível, só para manter o visual igual) */}
          <Circle cx={12} cy={20} r={2} fill="transparent" />
        </Svg>
        {/* Badalo animado sobreposto na posição exata do Feather */}
        <RNAnimated.View
          style={{
            position: 'absolute',
            left,
            top,
            width: 4,
            height: 4,
            alignItems: 'center',
            justifyContent: 'center',
            transform: [{ translateX: badaloTranslateX }],
          }}
          pointerEvents="none"
        >
          <Svg width={4} height={4} viewBox="0 0 4 4">
            <Circle cx={2} cy={2} r={2} fill={color} />
          </Svg>
        </RNAnimated.View>
      </View>
    );
  };

  function shakeBadalo(callback?: () => void) {
    notifBadaloAnim.setValue(0);
    RNAnimated.sequence([
      RNAnimated.timing(notifBadaloAnim, { toValue: 1, duration: 60, useNativeDriver: true }),
      RNAnimated.timing(notifBadaloAnim, { toValue: -1, duration: 60, useNativeDriver: true }),
      RNAnimated.timing(notifBadaloAnim, { toValue: 1, duration: 60, useNativeDriver: true }),
      RNAnimated.timing(notifBadaloAnim, { toValue: 0, duration: 60, useNativeDriver: true }),
    ]).start(() => { if (callback) callback(); });
  }

  const handleOpenNotificationModal = () => {
    setShowNotificationModal(true);
    notificationModalAnim.setValue(0);
    RNAnimated.timing(notificationModalAnim, {
      toValue: 1,
      duration: 350,
      useNativeDriver: true,
      easing: Easing.out(Easing.ease),
    }).start(() => {
      shakeBadalo(() => setBellColor('#E76F51'));
    });
  };

  const handleCloseNotificationModal = () => {
    shakeBadalo(() => {
      setBellColor('#fff');
      setTimeout(() => {
        RNAnimated.timing(notificationModalAnim, {
          toValue: 0,
          duration: 350,
          useNativeDriver: true,
          easing: Easing.in(Easing.ease),
        }).start(() => setShowNotificationModal(false));
      }, 80); 
    });
  };

  useEffect(() => {
    // Esconde a tab bar no parent padrão
    if (navigation?.getParent) {
      const parent = navigation.getParent();
      if (parent && parent.setOptions) {
        parent.setOptions({ tabBarStyle: showModal ? { display: 'none' } : undefined });
      }
    }
  }, [showModal, navigation]);

  // Wrapper para garantir left fixo ao final
  const AnimatedMenuIcon = ({ progress, color = '#fff', size = 28, highlight = false }: { progress: RNAnimated.Value, color?: string, size?: number, highlight?: boolean }) => {
    const dotWidth = 6;
    const dotHeight = 6;
    const dotRadius = 3;
    const barWidthMax = 20;
    const barHeight = 3;
    const barRadius = 2;
    // Posições das barras originais (menu)
    const barYs = [0, 8, 16];
    // Sempre centraliza pelo centro do container
    const getLeft = (w: number) => (size - w) / 2;
    // Animated values
    const barWidth = progress.interpolate({ inputRange: [0, 1], outputRange: [barWidthMax, dotWidth] });
    const barR = progress.interpolate({ inputRange: [0, 1], outputRange: [barRadius, dotRadius] });
    const barH = progress.interpolate({ inputRange: [0, 1], outputRange: [barHeight, dotHeight] });
    const barLeft = progress.interpolate({ inputRange: [0, 1], outputRange: [getLeft(barWidthMax), getLeft(dotWidth)] });
    const topY = progress.interpolate({ inputRange: [0, 1], outputRange: [barYs[0], barYs[0]] });
    const middleY = progress.interpolate({ inputRange: [0, 1], outputRange: [barYs[1], barYs[1]] });
    const bottomY = progress.interpolate({ inputRange: [0, 1], outputRange: [barYs[2], barYs[2]] });
    const middleOpacity = progress.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0, 1] });
    const animatedColor = highlight ? progress.interpolate({ inputRange: [0, 1], outputRange: [color, '#E76F51'] }) : color;

    // Renderização única: barras e bolinhas SEMPRE nas mesmas posições
    return (
      <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
        {/* Top */}
        <RNAnimated.View
          style={{
            position: 'absolute',
            width: barWidth,
            height: barH,
            borderRadius: barR,
            backgroundColor: animatedColor,
            top: topY,
            left: barLeft,
          }}
        />
        {/* Middle */}
        <RNAnimated.View
          style={{
            position: 'absolute',
            width: barWidth,
            height: barH,
            borderRadius: barR,
            backgroundColor: animatedColor,
            top: middleY,
            left: barLeft,
            opacity: middleOpacity,
          }}
        />
        {/* Bottom */}
        <RNAnimated.View
          style={{
            position: 'absolute',
            width: barWidth,
            height: barH,
            borderRadius: barR,
            backgroundColor: animatedColor,
            top: bottomY,
            left: barLeft,
          }}
        />
      </View>
    );
  };

  // Animação customizada para o modal vindo da esquerda
  useEffect(() => {
    if (showModal) {
      modalAnim.setValue(0);
      RNAnimated.timing(modalAnim, {
        toValue: 1,
        duration: 350,
        useNativeDriver: true,
        easing: Easing.out(Easing.ease),
      }).start();
    } else {
      RNAnimated.timing(modalAnim, {
        toValue: 0,
        duration: 350,
        useNativeDriver: true,
        easing: Easing.in(Easing.ease),
      }).start(() => setShowModal(false));
    }
  }, [showModal]);

  useEffect(() => {
    if (params.refresh === '1') {
      // Limpa o parâmetro da URL após o refresh automático
      onRefresh();
      setTimeout(() => {
        router.replace('/(tabs)/home');
      }, 100);
    }
  }, [params.refresh]);

  function formatFullDate(dateString: string) {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffSecs = Math.floor(diffMs / 1000);
    const diffMins = Math.floor(diffSecs / 60);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);
    
    // Se for menos de 24 horas, usa tempo relativo
    if (diffDays < 1) {
      if (diffSecs < 60) return 'agora';
      if (diffMins < 60) return `${diffMins}min`;
      return `${diffHours}h`;
    }
    
    // Se for menos de 7 dias, mostra quantidade de dias
    if (diffDays < 7) {
      return `${diffDays}d`;
    }
    
    // Caso contrário, mostra data abreviada (ex: 7 nov)
    const dia = date.getDate();
    const mes = date.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
    const ano = date.getFullYear();
    const anoAtual = now.getFullYear();
    
    // Se for do mesmo ano, não mostra o ano
    if (ano === anoAtual) {
      return `${dia} ${mes}`;
    }
    
    // Se for de outro ano, mostra o ano
    return `${dia} ${mes} ${ano}`;
  }

  const handleLike = async (postId: string) => {
    const alreadyLiked = userLikes[postId];
    const newLikedState = !alreadyLiked;

    // Otimisticamente atualiza a UI
    setUserLikes(prev => ({ ...prev, [postId]: newLikedState }));
    setLikeCounts(counts => {
      const current = counts[postId] ?? 0;
      const newCount = current + (newLikedState ? 1 : -1);
      
      // Animações (mantidas como estavam)
      if (likeCountAnims[postId]) {
        Animated.timing(likeCountAnims[postId], { toValue: newCount > 0 ? 1 : 0, duration: 160, useNativeDriver: true }).start();
      }
      if (likeCountWidthAnims[postId]) {
        const targetWidth = newCount === 0 ? 0 : (newCount > 99 ? 32 : (newCount >= 10 ? 24 : 18));
        Animated.timing(likeCountWidthAnims[postId], { toValue: targetWidth, duration: 160, useNativeDriver: false, easing: Easing.out(Easing.ease) }).start();
      }
      
      return { ...counts, [postId]: newCount };
    });

    if (likeAnims[postId]) {
      Animated.sequence([
        Animated.timing(likeAnims[postId], { toValue: 1.3, duration: 120, useNativeDriver: true }),
        Animated.timing(likeAnims[postId], { toValue: 1, duration: 120, useNativeDriver: true }),
      ]).start();
    }

    // Animação de coração flutuante apenas ao curtir
    if (newLikedState) {
      const heartId = Date.now();
      const heartAnim = new Animated.Value(0);
      
      setFloatingHearts(prev => ({
        ...prev,
        [postId]: [...(prev[postId] || []), { id: heartId, anim: heartAnim }]
      }));

      Animated.timing(heartAnim, {
        toValue: 1,
        duration: 1200,
        useNativeDriver: true,
        easing: Easing.out(Easing.ease),
      }).start(() => {
        // Remove coração após animação
        setFloatingHearts(prev => ({
          ...prev,
          [postId]: (prev[postId] || []).filter(h => h.id !== heartId)
        }));
      });
    }

    try {
      const userId = getUserId();
      await api.post(`/posts/${postId}/like`, { userId });
    } catch (error) {
      // Erro silencioso ao curtir/descurtir
      
      // Reverte a UI em caso de falha
      setUserLikes(prev => ({ ...prev, [postId]: alreadyLiked }));
      setLikeCounts(counts => {
        const current = counts[postId] ?? 0;
        const revertedCount = current + (newLikedState ? -1 : 1);

        if (likeCountAnims[postId]) {
          Animated.timing(likeCountAnims[postId], { toValue: revertedCount > 0 ? 1 : 0, duration: 160, useNativeDriver: true }).start();
        }
        if (likeCountWidthAnims[postId]) {
          const targetWidth = revertedCount === 0 ? 0 : (revertedCount > 99 ? 32 : (revertedCount >= 10 ? 24 : 18));
          Animated.timing(likeCountWidthAnims[postId], { toValue: targetWidth, duration: 160, useNativeDriver: false, easing: Easing.out(Easing.ease) }).start();
        }

        return { ...counts, [postId]: revertedCount };
      });
    }
  };

  const handleFire = async (postId: string) => {
    const alreadyFired = userFires[postId];
    const newFiredState = !alreadyFired;

    // Otimisticamente atualiza a UI
    setUserFires(prev => ({ ...prev, [postId]: newFiredState }));
    setFireCounts(counts => ({
      ...counts,
      [postId]: (counts[postId] ?? 0) + (newFiredState ? 1 : -1),
    }));

    if (fireAnims[postId]) {
      Animated.sequence([
        Animated.timing(fireAnims[postId], { toValue: 1.3, duration: 120, useNativeDriver: true }),
        Animated.timing(fireAnims[postId], { toValue: 1, duration: 120, useNativeDriver: true }),
      ]).start();
    }

    try {
      const userId = getUserId();
      await api.post(`/posts/${postId}/flame`, { userId });
      DeviceEventEmitter.emit('negotiations:reload');

    } catch (error) {
      // Erro silencioso ao flamar/desflamar
      
      // Reverte a UI em caso de falha
      setUserFires(prev => ({ ...prev, [postId]: alreadyFired }));
      setFireCounts(counts => ({
        ...counts,
        [postId]: (counts[postId] ?? 0) + (newFiredState ? -1 : 1),
      }));
    }
  };

  const handleShare = async (post: Post) => {
    try {
      const messageParts: string[] = [];
      if (post.caption) messageParts.push(post.caption);
      const imageFullUrl = post.imageUrl ? `${apiBaseUrl}${post.imageUrl}` : undefined;
      await Share.share({
        message: messageParts.join('\n'),
        url: imageFullUrl,
      });
    } catch (e) {
      // Erro silencioso ao compartilhar
    }
  };

  // Comentários: abrir/fechar modal com animação de subida/descida
  const handleOpenCommentsModal = (postId: string) => {
    setCurrentCommentsPostId(postId);
    setShowCommentsModal(true);
    commentsDragY.setValue(0);
    setCommentText('');
    // Inicia a animação de subida imediatamente ao clicar
    commentsModalAnim.setValue(0);
    RNAnimated.timing(commentsModalAnim, {
      toValue: 1,
      duration: 240,
      useNativeDriver: true,
      easing: Easing.out(Easing.cubic),
    }).start();
    // Se já temos comentários em cache, mostra imediatamente
    const cached = commentsByPost[postId];
    if (cached && cached.length > 0) {
      skeletonOpacity.setValue(0);
      commentsOpacity.setValue(1);
      setCommentsLoadingByPost(prev => ({ ...prev, [postId]: false }));
      return; // Não refaz fetch imediato (poderíamos optar por refetch em background)
    }

    // Reset das animações para novo carregamento
    skeletonOpacity.setValue(1);
    commentsOpacity.setValue(0);
    setCommentsLoadingByPost(prev => ({ ...prev, [postId]: true }));

    // Deferir o carregamento para após o modal estar visível
    setTimeout(async () => {
      try {
        const res = await api.get(`/posts/${postId}/comments`);
        const raw = res.data;
        const arr = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];
        let mapped: Comment[] = [];
        if (Array.isArray(arr)) {
          mapped = arr.map((c: any, idx: number) => ({
            id: String(c.id ?? idx),
            userName: resolveDisplayName(c.user) || 'Usuário',
            text: c.content ?? c.text ?? c.comment ?? c.body ?? c.message ?? '',
            createdAt: c.createdAt ?? new Date().toISOString(),
            userProfilePicture: c.user?.profilePicture ?? null,
            userType: c.user?.userType ?? null,
          }));
          setCommentsErrorByPost(prev => ({ ...prev, [postId]: null }));
        } else {
          setCommentsErrorByPost(prev => ({ ...prev, [postId]: 'Formato inesperado da resposta.' }));
        }
        setCommentsByPost(prev => ({ ...prev, [postId]: mapped }));
      } catch (error: any) {
        setCommentsErrorByPost(prev => ({ ...prev, [postId]: error?.message || 'Erro ao carregar comentários.' }));
      } finally {
        setCommentsLoadingByPost(prev => ({ ...prev, [postId]: false }));
        // Mostrar conteúdo (mesmo vazio ou com erro)
        RNAnimated.timing(skeletonOpacity, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
          easing: Easing.out(Easing.ease),
        }).start(() => {
          RNAnimated.timing(commentsOpacity, {
            toValue: 1,
            duration: 220,
            useNativeDriver: true,
            easing: Easing.out(Easing.ease),
          }).start();
        });
      }
    }, 0);
  };

  const handleCloseCommentsModal = () => {
    RNAnimated.timing(commentsModalAnim, {
      toValue: 0,
      duration: 280,
      useNativeDriver: true,
      easing: Easing.in(Easing.ease),
    }).start(() => {
      setShowCommentsModal(false);
      setCurrentCommentsPostId(null);
      setCommentText('');
    });
  };

  const handleSendComment = async () => {
    // Bloqueia envio para usuários visitantes
    if (isGuest) {
      return;
    }
    const text = commentText.trim();
    if (!text || !currentCommentsPostId) return;
    const postId = currentCommentsPostId;
    const ownDisplayName =
      resolveDisplayName({
        name: user?.name ?? null,
        establishmentName: (user as any)?.establishmentName ?? null,
        userType: user?.userType ?? null,
      }) || 'Você';
    const optimistic: Comment = {
      id: `${Date.now()}`,
      userName: ownDisplayName,
      text,
      createdAt: new Date().toISOString(),
      userProfilePicture: user?.profilePicture || null,
      userType: user?.userType ?? null,
    };
    setCommentsByPost(prev => ({
      ...prev,
      [postId]: [optimistic, ...(prev[postId] ?? [])],
    }));
    setCommentCounts(prev => ({
      ...prev,
      [postId]: (prev[postId] ?? 0) + 1,
    }));
    setCommentText('');
    try {
      await api.post(`/posts/${postId}/comments`, { userId: getUserId(), content: text, text });
    } catch (_e) {
      setCommentsErrorByPost(prev => ({ ...prev, [postId]: 'Falha ao enviar comentário.' }));
    }
  };

  useEffect(() => {
    setMenuActive(false); 
    return () => {};
  }, []);

  // Listener para scroll ao topo e refresh quando clicar na tab home já estando nela
  useEffect(() => {
    const unsubscribe = navigation.addListener('tabPress' as any, (e: any) => {
      // Scroll suave para o topo com um offset negativo para mostrar o refresh
      scrollRef.current?.scrollTo({ y: -60, animated: true });
      
      // Aguarda um pouco para o scroll começar e então faz o refresh
      setTimeout(() => {
        setRefreshing(true);
        const minTime = new Promise(resolve => setTimeout(resolve, 1000));
        const fetchPromise = fetchPosts();
        
        Promise.all([minTime, fetchPromise]).finally(() => {
          setRefreshing(false);
          // Volta ao topo normal após o refresh
          setTimeout(() => {
            scrollRef.current?.scrollTo({ y: 0, animated: true });
          }, 100);
        });
      }, 200);
    });

    return unsubscribe;
  }, [navigation, fetchPosts]);

  // Tab bar não depende mais de overlay; padding fixo.
  const bottomPadding = 90;

  return (
    <>
      <View style={[styles.container, { paddingBottom: bottomPadding }]}>
        {/* Header sempre visível, acima de tudo */}
        <View style={styles.headerAbsolute}>
        <TouchableOpacity
          onPress={handleMenuPress}
          style={[{ zIndex: 10 }, styles.menuIconMargin]}
        >
          <AnimatedMenuIcon progress={iconProgress} color="#fff" size={24} highlight={menuActive} />
        </TouchableOpacity>
        {/* Ícone de notificações desativado e apagado */}
        {!menuActive && (
          <TouchableOpacity
            style={styles.notificationIconMargin}
            activeOpacity={1}
            disabled
          >
            <Feather name="bell" size={24} color="#888" />
          </TouchableOpacity>
        )}
        </View>
      {/* Ícone custom de refresh removido */}
      {/* Overlay de menu customizado usando Modal para cobrir toda a tela, inclusive a tab bar */}
      {showModal && (
        <Modal visible={true} transparent animationType="none" onRequestClose={handleCloseMenu}>
          <RNAnimated.View
            style={{
              flex: 1,
              transform: [
                {
                  translateX: modalAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-400, 0],
                  }),
                },
              ],
            }}
          >
            <View style={styles.menuFullScreen}>
              {/* Header do menu dentro do Modal com título alinhado ao X e linha inferior */}
              <View style={[styles.headerAbsolute, { paddingTop: 68, paddingBottom: 12 }] }>
                <View style={{ flexDirection: 'row', alignItems: 'center', width: '100%', position: 'relative' }}>
                  <TouchableOpacity
                    onPress={handleCloseMenu}
                    style={{ zIndex: 10, paddingLeft: 28, paddingRight: 12 }}
                  >
                    <Ionicons name="close" size={28} color="#fff" />
                  </TouchableOpacity>
                  {/* Título centralizado absoluto para garantir centro perfeito */}
                  <View style={{ position: 'absolute', left: 0, right: 0, alignItems: 'center' }} pointerEvents="none">
                    <Text style={[styles.menuTitle, { marginBottom: 0 }]}>Menu</Text>
                  </View>
                </View>
              </View>
              {/* Itens do menu */}
              <View style={[styles.menuBoxFull, { paddingTop: 68 + 56 }]}>
                {isGuest ? (
                  <View style={[styles.menuItem, { opacity: 0.4 }]}>
                    <View style={styles.menuItemRow}>
                      <Feather name="briefcase" size={22} color="#888888" style={styles.menuItemIcon} />
                      <Text style={[styles.menuItemText, { color: '#888888' }]}>Vagas</Text>
                    </View>
                  </View>
                ) : (
                  <TouchableOpacity style={styles.menuItem} onPress={handleOpenVagasModal}>
                    <View style={styles.menuItemRow}>
                      <Feather name="briefcase" size={22} color="#fff" style={styles.menuItemIcon} />
                      <Text style={styles.menuItemText}>Vagas</Text>
                    </View>
                  </TouchableOpacity>
                )}
                <View style={styles.menuItemSeparator} />
                {isGuest ? (
                  <View style={[styles.menuItem, { opacity: 0.4 }]}>
                    <View style={styles.menuItemRow}>
                      <Feather name="credit-card" size={22} color="#888888" style={styles.menuItemIcon} />
                      <Text style={[styles.menuItemText, { color: '#888888' }]}>Planos</Text>
                    </View>
                  </View>
                ) : (
                  <TouchableOpacity style={styles.menuItem} onPress={handleOpenPlansModal}>
                    <View style={styles.menuItemRow}>
                      <Feather name="credit-card" size={22} color="#fff" style={styles.menuItemIcon} />
                      <Text style={styles.menuItemText}>Planos</Text>
                    </View>
                  </TouchableOpacity>
                )}
                <View style={styles.menuItemSeparator} />
                {isGuest ? (
                  <View style={[styles.menuItem, { opacity: 0.4 }]}>
                    <View style={styles.menuItemRow}>
                      <Feather name="settings" size={22} color="#888888" style={styles.menuItemIcon} />
                      <Text style={[styles.menuItemText, { color: '#888888' }]}>Configurações</Text>
                    </View>
                  </View>
                ) : (
                  <TouchableOpacity style={styles.menuItem} onPress={handleOpenSettingsModal}>
                    <View style={styles.menuItemRow}>
                      <Feather name="settings" size={22} color="#fff" style={styles.menuItemIcon} />
                      <Text style={styles.menuItemText}>Configurações</Text>
                    </View>
                  </TouchableOpacity>
                )}
                <View style={styles.menuItemSeparator} />
                <TouchableOpacity style={styles.menuItem} onPress={() => { router.replace('/'); handleCloseMenu(); }}>
                  <View style={styles.menuItemRow}>
                    <Feather name="log-out" size={22} color="#fff" style={styles.menuItemIcon} />
                    <Text style={styles.menuItemText}>Sair</Text>
                  </View>
                </TouchableOpacity>
              </View>
            </View>
          </RNAnimated.View>
        </Modal>
      )}
      {/* Notificações desativadas */}
      <TouchableOpacity style={styles.closeButton} onPress={() => router.replace('/')}>
        <Text style={styles.closeButtonText}>×</Text>
      </TouchableOpacity>
      
      <View style={{ flex: 1 }}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <ThemedRefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              color="#FFFFFF"
              progressBackgroundColor="#1E1E1E"
            />
          }
          scrollEnabled={!showModal && !showNotificationModal && !showCommentsModal}
        >
        {posts.map((post, idx) => {
          const isFirst = idx === 0;
          const onlyImage = !!post.imageUrl && (!post.caption || post.caption.trim() === '');
          const heartColor = isGuest ? '#888' : (userLikes[post.id] ? '#E76F51' : '#fff');
          
          // Lógica para mostrar o ícone de fogo
          const currentUserType = (user?.userType || '').toLowerCase().trim();
          const postAuthorType = (post.user?.userType || '').toLowerCase().trim();
          
          // Verifica se o usuário atual é Chef
          const isCurrentUserChef = currentUserType.includes('chef') || 
                                     (!currentUserType.includes('estabelecimento') && 
                                      !currentUserType.includes('establishment') && 
                                      !currentUserType.includes('contratante') && 
                                      !currentUserType.includes('contractor') &&
                                      !currentUserType.includes('hirer'));
          
          // Verifica se o autor do post é Chef
          const isPostAuthorChef = postAuthorType.includes('chef') || 
                                    (!postAuthorType.includes('estabelecimento') && 
                                     !postAuthorType.includes('establishment') && 
                                     !postAuthorType.includes('contratante') && 
                                     !postAuthorType.includes('contractor') &&
                                     !postAuthorType.includes('hirer'));
          
          // Verifica se o usuário atual é Estabelecimento ou Contratante
          const isCurrentUserEstabOrContractor = currentUserType.includes('estabelecimento') || 
                                                   currentUserType.includes('establishment') ||
                                                   currentUserType.includes('contratante') ||
                                                   currentUserType.includes('contractor') ||
                                                   currentUserType.includes('hirer');
          
          // Determina se deve mostrar o ícone de fogo
          let shouldShowFire = false;
          if (!isGuest) {
            if (isCurrentUserChef) {
              // Chef só vê fogo em posts de Estabelecimentos e Contratantes, não de outros Chefs
              shouldShowFire = !isPostAuthorChef;
            }
            // Estabelecimento e Contratante nunca veem ícone de fogo
            // (shouldShowFire já é false por padrão)
          }
          // Verifica se o Chef possui as 2 tags (aceita roleTag ou role, interestTag ou interest) em formato canônico
          const normalizeCanonical = (val: any) => {
            if (typeof val !== 'string') return '';
            const upper = val.trim().toUpperCase();
            if (!upper || /^(NULL|UNDEFINED|NONE|FALSE)$/i.test(upper)) return '';
            return upper.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
          };
          const rawRoleTag = (user as any)?.roleTag ?? (user as any)?.role ?? '';
          const rawInterestTag = (user as any)?.interestTag ?? (user as any)?.interest ?? '';
          const roleCode = normalizeCanonical(rawRoleTag);
          const interestCode = normalizeCanonical(rawInterestTag);
          const hasRoleTag = Boolean(roleCode) && Boolean(ROLE_TAG_LABELS[roleCode]);
          const hasInterestTag = Boolean(interestCode) && Boolean(INTEREST_TAG_LABELS[interestCode]);
          const hasBothTags = hasRoleTag && hasInterestTag;
          
          const fireColor = (!shouldShowFire || (isCurrentUserChef && !hasBothTags))
            ? '#888'
            : (userFires[post.id] ? '#E76F51' : '#fff');
          const likeCountValue = likeCounts[post.id] ?? 0;
          const likeDisplay = likeCountValue > 99 ? '99+' : String(likeCountValue);
          const likeLen = likeDisplay.length;
          const counterWidth = (likeCountValue === 0) ? 0 : (likeLen >= 3 ? 32 : likeLen === 2 ? 24 : 18);
          const counterMarginLeft = likeCountValue > 0 ? -1 : 0;
          const commentMarginLeft = (likeCountValue === 0)
            ? 2
            : (likeLen === 1 || likeLen === 2)
              ? 0
              : 1;
          const postTags = getPostTags(post.tags);
          const authorDetails: (PostAuthor & { userId?: string | number | null }) = {
            id: post.user?.id ?? post.userId ?? null,
            userId: post.userId ?? null,
            name: post.user?.name ?? null,
            establishmentName: (post.user as any)?.establishmentName ?? null,
            profilePicture: post.user?.profilePicture ?? null,
            coverPicture: post.user?.coverPicture ?? null,
            city: post.user?.city ?? null,
            userType: post.user?.userType ?? null,
            role: post.user?.role ?? null,
            interest: post.user?.interest ?? null,
          };

          // Proteção contra valores undefined
          const likeAnimValue = likeAnims[post.id] || new Animated.Value(1);
          const fireAnimValue = fireAnims[post.id] || new Animated.Value(1);
          const likeCountAnimValue = likeCountAnims[post.id] || new Animated.Value(likeCountValue > 0 ? 1 : 0);
          const likeCountWidthAnimValue = likeCountWidthAnims[post.id] || new Animated.Value(counterWidth);
          return (
            <View style={[styles.post, isFirst ? styles.firstPost : null]} key={post.id}>
              <View style={styles.postHeader}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={styles.avatar}
                  onPress={() => goToUserProfile(authorDetails)}
                >
                  {post.user?.profilePicture && post.user.profilePicture.trim() !== '' ? (
                    <Image
                      source={{
                        uri: post.user.profilePicture.startsWith('http')
                          ? post.user.profilePicture
                          : `${apiBaseUrl}${post.user.profilePicture}`,
                      }}
                      style={[
                        styles.avatarImage,
                        (() => {
                          const postType = String(post.user?.userType || '').toLowerCase().trim();
                          const ownType = String(user?.userType || '').toLowerCase().trim();
                          return postType.includes('estabelecimento') || postType.includes('establishment') || postType === 'estab' ||
                            (!postType && (post.userId === user?.id || post.user?.id === user?.id) && 
                             (ownType.includes('estabelecimento') || ownType.includes('establishment')));
                        })() && styles.estabAvatarAdjust,
                        (() => {
                          const postType = String(post.user?.userType || '').toLowerCase().trim();
                          const ownType = String(user?.userType || '').toLowerCase().trim();
                          return postType.includes('contratante') || postType.includes('contractor') || postType.includes('hirer') ||
                            (!postType && (post.userId === user?.id || post.user?.id === user?.id) && 
                             (ownType.includes('contratante') || ownType.includes('contractor')));
                        })() && styles.contractorAvatarAdjust,
                      ]}
                    />
                  ) : (
                    <Image
                      source={(() => {
                        // Pega o tipo do post ou do usuário logado
                        const postType = String(post.user?.userType || '').toLowerCase().trim();
                        const ownType = String(user?.userType || '').toLowerCase().trim();
                        
                        //
                        
                        // Verifica estabelecimento (case insensitive)
                        if (postType.includes('estabelecimento') || postType.includes('establishment') || postType === 'estab') {
                          
                          return require('../../assets/images/3DESTABELECIMENTO.png');
                        }
                        
                        // Verifica contratante
                        if (postType.includes('contratante') || postType.includes('contractor') || postType.includes('hirer')) {
                          
                          return require('../../assets/images/3DMAO.png');
                        }
                        
                        // Se não tem tipo mas é o próprio usuário
                        if (!postType && (post.userId === user?.id || post.user?.id === user?.id)) {
                          if (ownType.includes('estabelecimento') || ownType.includes('establishment')) {
                            
                            return require('../../assets/images/3DESTABELECIMENTO.png');
                          }
                          if (ownType.includes('contratante') || ownType.includes('contractor')) {
                            
                            return require('../../assets/images/3DMAO.png');
                          }
                        }
                        
                        
                        return require('../../assets/images/3DCCHEF.png');
                      })()}
                      style={[
                        styles.avatarImage,
                        (() => {
                          const postType = String(post.user?.userType || '').toLowerCase().trim();
                          const ownType = String(user?.userType || '').toLowerCase().trim();
                          const isEstab = postType.includes('estabelecimento') || postType.includes('establishment') || postType === 'estab' ||
                            (!postType && (post.userId === user?.id || post.user?.id === user?.id) && 
                             (ownType.includes('estabelecimento') || ownType.includes('establishment')));
                          return isEstab;
                        })() && styles.estabAvatarAdjust,
                        (() => {
                          const postType = String(post.user?.userType || '').toLowerCase().trim();
                          const ownType = String(user?.userType || '').toLowerCase().trim();
                          const isContractor = postType.includes('contratante') || postType.includes('contractor') || postType.includes('hirer') ||
                            (!postType && (post.userId === user?.id || post.user?.id === user?.id) && 
                             (ownType.includes('contratante') || ownType.includes('contractor')));
                          return isContractor;
                        })() && styles.contractorAvatarAdjust,
                      ]}
                    />
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => goToUserProfile(authorDetails)}
                  style={{ flex: 1 }}
                >
                  <Text style={styles.name}>{resolveDisplayName(post.user) || 'Anônimo'}</Text>
                  <Text style={styles.timestamp}>{formatFullDate(post.createdAt)}</Text>
                </TouchableOpacity>
                {post.user?.userType && (
                  <View style={styles.userTypeBadge}>
                    <Text style={styles.userTypeBadgeText}>{formatUserType(post.user.userType)}</Text>
                  </View>
                )}
              </View>

              {/* Se for só texto (sem imagem), mostra antes dos ícones */}
              {!!post.caption && !post.imageUrl && (
                <Text style={[
                  styles.content,
                  { marginBottom: 8, marginTop: 0 }
                ]}>
                  {cleanInvisibleChars(post.caption)}
                </Text>
              )}

              {/* Se tiver imagem e texto, agora mostra o texto antes da imagem (sem nome) */}
              {!!post.caption && post.imageUrl && (
                <Text style={[
                  styles.content,
                  { marginBottom: 12, marginTop: 0 }
                ]}>
                  {cleanInvisibleChars(post.caption)}
                </Text>
              )}

              {post.imageUrl && (
                <View style={{ marginHorizontal: -16 }}>
                  <Image
                    source={{ uri: post.imageUrl }}
                    resizeMode="cover"
                    style={[
                      styles.postImage,
                      { marginTop: 0, marginBottom: !!post.caption ? 6 : 4 } 
                    ]}
                  />
                </View>
              )}

              {/* Linha de ações: ícones alinhados e com espaçamento menor no rodapé */}
              <View
                style={[
                  styles.likeRow,
                  {
                    marginTop: 6,
                    alignSelf: 'flex-start',
                  },
                ]}
              >
                <View style={styles.postActionsLeft}>
                  {/* Curtir */}
                  <TouchableOpacity
                    activeOpacity={isGuest ? 1 : 0.7}
                    onPress={() => { if (isGuest) return; handleLike(post.id); }}
                    style={styles.actionButton}
                  >
                    <Animated.View style={{ transform: [{ scale: likeAnimValue }] }}>
                      <MaterialCommunityIcons
                        name={userLikes[post.id] ? "heart" : "heart-outline"}
                        size={26}
                        color={heartColor}
                      />
                    </Animated.View>
                    {/* Corações flutuantes */}
                    {(floatingHearts[post.id] || []).map(heart => {
                      const translateY = heart.anim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, -80]
                      });
                      const opacity = heart.anim.interpolate({
                        inputRange: [0, 0.3, 1],
                        outputRange: [1, 1, 0]
                      });
                      const scale = heart.anim.interpolate({
                        inputRange: [0, 0.3, 1],
                        outputRange: [1, 1.2, 0.8]
                      });
                      
                      return (
                        <Animated.View
                          key={heart.id}
                          style={{
                            position: 'absolute',
                            left: 3,
                            top: -5,
                            transform: [{ translateY }, { scale }],
                            opacity,
                          }}
                          pointerEvents="none"
                        >
                          <MaterialCommunityIcons
                            name="heart"
                            size={32}
                            color="#E76F51"
                          />
                        </Animated.View>
                      );
                    })}
                  </TouchableOpacity>
                  {/* Contador de curtidas com animação e largura responsiva conforme quantidade de dígitos */}
                  <Animated.View pointerEvents="none" style={{ marginLeft: counterMarginLeft, width: likeCountWidthAnimValue, alignItems: 'flex-start' }}>
                    <Animated.Text
                      style={[
                        styles.likeCount,
                        {
                          color: heartColor,
                          opacity: likeCountAnimValue,
                          transform: [{ scale: likeCountAnimValue }],
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {likeDisplay}
                    </Animated.Text>
                  </Animated.View>

                  {/* Comentários */}
                  <TouchableOpacity
                    onPress={() => { if (isGuest) return; handleOpenCommentsModal(post.id); }}
                    activeOpacity={isGuest ? 1 : 0.7}
                    disabled={isGuest}
                    style={[styles.actionButton, { marginLeft: commentMarginLeft }]}
                  >
                    {((commentCounts[post.id] ?? 0) > 0) ? (
                      <Ionicons name="chatbubble-ellipses-outline" size={24} color={isGuest ? '#888' : '#fff'} />
                    ) : (
                      <Ionicons name="chatbubble-outline" size={24} color={isGuest ? '#888' : '#fff'} />
                    )}
                  </TouchableOpacity>

                  {/* Interesse (fogo) - só exibe se shouldShowFire for true */}
                  {shouldShowFire && (
                    <TouchableOpacity
                      onPress={() => {
                        if (isGuest) return;
                        if (isCurrentUserChef && !hasBothTags) {
                          const needRole = !hasRoleTag;
                          const needInterest = !hasInterestTag;
                          let msg = 'Para usar o fogo de interesse, defina 2 tags no seu perfil: Cargo e Interesse.';
                          if (needRole && !needInterest) msg = 'Para usar o fogo de interesse, defina a tag de Cargo no seu perfil.';
                          if (!needRole && needInterest) msg = 'Para usar o fogo de interesse, defina a tag de Interesse no seu perfil.';
                          setMissingTagsHint(msg);
                          setShowTagsRequirementModal(true);
                          return;
                        }
                        handleFire(post.id);
                        if (isCurrentUserChef && hasBothTags) {
                          // Exibe mensagem informativa somente na primeira vez na sessão
                          if (!hasShownFireRedirectInfoSession) {
                            setShowFireRedirectInfo(true);
                            hasShownFireRedirectInfoSession = true;
                          }
                        }
                      }}
                      activeOpacity={isGuest ? 1 : (isCurrentUserChef && !hasBothTags) ? 1 : 0.7}
                      style={[
                        styles.actionButton,
                        { marginLeft: 0 },
                        (isCurrentUserChef && !hasBothTags) && { opacity: 0.45 }
                      ]}
                    >
                      <Animated.View style={{ transform: [{ scale: fireAnimValue }] }}>
                        {userFires[post.id]
                          ? (<Ionicons name="flame" size={26} color={fireColor} />)
                          : (<Ionicons name="flame-outline" size={26} color={fireColor} />)}
                      </Animated.View>
                    </TouchableOpacity>
                  )}
                </View>

                {postTags.length > 0 && (
                  <View style={styles.postTagRow}>
                    {postTags.map((t, index) => (
                      <View
                        key={`${post.id}-tag-${t.label}-${index}`}
                        style={[
                          styles.postTagChip,
                          t.type === 'interest' && styles.postTagChipWhite,
                        ]}
                      >
                        <Text
                          style={[
                            styles.postTagChipText,
                            t.type === 'interest' && styles.postTagChipTextDark,
                          ]}
                        >
                          {t.label}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            </View>
          );
        })}
        {posts.length > 0 && (
          <View style={styles.feedEnd}>
            <Text style={styles.feedEndText}>a cozinha fechou</Text>
          </View>
        )}
        </ScrollView>
      </View>
      {/* Modal de Comentários: estilo Instagram (tela cheia com teclado) */}
      {showCommentsModal && (
        <Modal visible={true} transparent animationType="none" onRequestClose={handleCloseCommentsModal}>
          <View style={{ flex: 1 }}>
            <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' }}>
              {/* Backdrop para fechar ao tocar fora (sempre, inclusive com teclado aberto) */}
              <TouchableOpacity 
                style={{ flex: 1 }} 
                activeOpacity={1} 
                onPress={handleCloseCommentsModal} 
              />
              {/* Bottom Sheet - expande para tela cheia quando teclado abre (com animação) */}
              <RNAnimated.View
                style={{
                  height: SHEET_HEIGHT,
                  width: '100%',
                  backgroundColor: '#242424',
                  borderTopLeftRadius: 16,
                  borderTopRightRadius: 16,
                  paddingTop: 12,
                  paddingHorizontal: 16,
                  paddingBottom: 0,
                  flexDirection: 'column',
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  transform: [
                    {
                      translateY: commentsModalAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [SHEET_HEIGHT, 0],
                      }),
                    },
                  ],
                }}
              >
                {/* Handle - sempre visível */}
                <View style={{ alignItems: 'center', marginBottom: 8 }}>
                  <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.2)' }} />
                </View>
                {/* Header */}
                <View style={styles.commentsHeader}>
                  <Text style={styles.commentsTitle}>Comentários</Text>
                </View>
                {/* Linha separadora abaixo do título, marcando o início da lista */}
                <View style={styles.commentsSeparator} />
                {/* Lista de comentários - ocupa espaço disponível */}
                <View style={{ flex: 1 }}>
                  <ScrollView
                    contentContainerStyle={{ paddingBottom: kbHeight > 0 ? SCREEN_HEIGHT : 80, paddingTop: 4 }}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={true}
                  >
                    {commentsLoadingByPost[currentCommentsPostId ?? ''] ? (
                      // Skeleton loading com animação
                      <RNAnimated.View style={{ opacity: skeletonOpacity }}>
                        {[1, 2, 3].map((skeletonId) => (
                          <View key={`skeleton-${skeletonId}`} style={styles.commentItemRow}>
                            {/* Avatar skeleton */}
                            <View style={[styles.commentAvatar, { backgroundColor: '#3A3A3A' }]} />
                            <View style={{ flex: 1 }}>
                              {/* Nome e tempo skeleton */}
                              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                                <View style={{ width: 80, height: 12, backgroundColor: '#3A3A3A', borderRadius: 4 }} />
                                <View style={{ width: 4, height: 4, backgroundColor: '#3A3A3A', borderRadius: 2, marginHorizontal: 6 }} />
                                <View style={{ width: 40, height: 12, backgroundColor: '#3A3A3A', borderRadius: 4 }} />
                              </View>
                              {/* Texto skeleton - linhas variadas */}
                              <View style={{ width: skeletonId === 1 ? '90%' : skeletonId === 2 ? '75%' : '85%', height: 14, backgroundColor: '#3A3A3A', borderRadius: 4, marginBottom: 3 }} />
                              {skeletonId !== 3 && (
                                <View style={{ width: skeletonId === 1 ? '60%' : '50%', height: 14, backgroundColor: '#3A3A3A', borderRadius: 4 }} />
                              )}
                            </View>
                          </View>
                        ))}
                      </RNAnimated.View>
                    ) : (
                      <RNAnimated.View style={{ opacity: commentsOpacity }}>
                        {(commentsByPost[currentCommentsPostId ?? ''] ?? []).map((c) => (
                      <View key={c.id} style={styles.commentItemRow}>
                        {c.userProfilePicture ? (
                          <Image 
                            source={{ 
                              uri: c.userProfilePicture.startsWith('http') 
                                ? c.userProfilePicture 
                                : `${apiBaseUrl}${c.userProfilePicture}` 
                            }} 
                            style={[
                              styles.commentAvatar,
                              (
                                c.userType?.toUpperCase() === 'ESTABELECIMENTO' ||
                                (!c.userType && c.userName === (user?.name || 'Você') && user?.userType?.toUpperCase() === 'ESTABELECIMENTO')
                              ) && styles.estabAvatarAdjust,
                              (
                                c.userType?.toUpperCase() === 'CONTRATANTE' ||
                                (!c.userType && c.userName === (user?.name || 'Você') && user?.userType?.toUpperCase() === 'CONTRATANTE')
                              ) && styles.contractorAvatarAdjust,
                            ]} 
                          />
                        ) : (
                          <Image 
                            source={(() => {
                              const normalizedType = (c.userType || '').toUpperCase();
                              const normalizedOwnType = (user?.userType || '').toUpperCase();
                              const isEstab = (
                                normalizedType === 'ESTABELECIMENTO' || normalizedType === 'ESTABLISHMENT' || normalizedType === 'ESTAB' ||
                                (!c.userType && c.userName === (user?.name || 'Você') && (normalizedOwnType === 'ESTABELECIMENTO' || normalizedOwnType === 'ESTABLISHMENT' || normalizedOwnType === 'ESTAB'))
                              );
                              const isContractor = (
                                normalizedType === 'CONTRATANTE' || normalizedType === 'CONTRACTOR' || normalizedType === 'HIRER' ||
                                (!c.userType && c.userName === (user?.name || 'Você') && (normalizedOwnType === 'CONTRATANTE' || normalizedOwnType === 'CONTRACTOR' || normalizedOwnType === 'HIRER'))
                              );
                              if (isEstab) return require('../../assets/images/3DESTABELECIMENTO.png');
                              if (isContractor) return require('../../assets/images/3DMAO.png');
                              return require('../../assets/images/3DCCHEF.png');
                            })()} 
                            style={[
                              styles.commentAvatar,
                              (
                                c.userType?.toUpperCase() === 'ESTABELECIMENTO' ||
                                (!c.userType && c.userName === (user?.name || 'Você') && user?.userType?.toUpperCase() === 'ESTABELECIMENTO')
                              ) && styles.estabAvatarAdjust,
                              (
                                c.userType?.toUpperCase() === 'CONTRATANTE' ||
                                (!c.userType && c.userName === (user?.name || 'Você') && user?.userType?.toUpperCase() === 'CONTRATANTE')
                              ) && styles.contractorAvatarAdjust,
                            ]} 
                          />
                        )}
                        <View style={{ flex: 1 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'baseline', flexWrap: 'nowrap' }}>
                            <Text style={styles.commentUserName} numberOfLines={1}>{c.userName}</Text>
                            <Text style={styles.commentDot}> · </Text>
                            <Text style={styles.commentTime}>{relativeTime(c.createdAt)}</Text>
                          </View>
                          <Text style={styles.commentText}>{c.text}</Text>
                        </View>
                      </View>
                        ))}
                        {(commentsByPost[currentCommentsPostId ?? ''] ?? []).length === 0 && !commentsErrorByPost[currentCommentsPostId ?? ''] && (
                          <Text style={{ color: '#bbb', textAlign: 'center', marginTop: 16 }}>Seja o primeiro a comentar</Text>
                        )}
                        {(commentsByPost[currentCommentsPostId ?? ''] ?? []).length === 0 && commentsErrorByPost[currentCommentsPostId ?? ''] && (
                          <Text style={{ color: '#E76F51', textAlign: 'center', marginTop: 16 }}>{commentsErrorByPost[currentCommentsPostId ?? '']}</Text>
                        )}
                      </RNAnimated.View>
                    )}
                  </ScrollView>
                </View>
                {/* Input removido daqui para virar overlay absoluto fora do sheet */}
              </RNAnimated.View>
              {/* Overlay absoluto do input de comentário, fora do sheet para não empurrar nada */}
              <RNAnimated.View
                style={{ position: 'absolute', left: 0, right: 0, bottom: kbHeightAnim, zIndex: 2000 }}
              >
                {/* Extensão do fundo cinza para baixo */}
                <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: -1000, backgroundColor: '#1E1E1E', zIndex: -1 }} />
                <RNAnimated.View style={[
                  styles.commentInputSection,
                  {
                    paddingBottom: Platform.OS === 'ios' ? 8 : 40,
                    paddingTop: 12,
                    marginBottom: inputMarginAnim,
                  }
                ]}>
                  <View style={styles.commentInputRow}>
                    {user?.profilePicture ? (
                      <Image 
                        source={{ 
                          uri: user.profilePicture.startsWith('http') 
                            ? user.profilePicture 
                            : `${apiBaseUrl}${user.profilePicture}` 
                        }} 
                        style={styles.commentInputAvatar} 
                      />
                    ) : (
                      <Image 
                        source={(() => {
                          const ut = user?.userType?.toUpperCase();
                          if (ut === 'ESTABELECIMENTO') return require('../../assets/images/3DESTABELECIMENTO.png');
                          if (ut === 'CONTRATANTE') return require('../../assets/images/3DMAO.png');
                          return require('../../assets/images/3DCCHEF.png');
                        })()}
                        style={[
                          styles.commentInputAvatar,
                          user?.userType?.toUpperCase() === 'ESTABELECIMENTO' && styles.estabAvatarAdjust,
                          user?.userType?.toUpperCase() === 'CONTRATANTE' && styles.contractorAvatarAdjust,
                        ]} 
                      />
                    )}
                    <TextInput
                      style={styles.commentInput}
                      placeholder={isGuest ? "Entre para comentar" : "Escreva um comentário..."}
                      placeholderTextColor="#888"
                      value={commentText}
                      onChangeText={setCommentText}
                      editable={!isGuest}
                      returnKeyType="send"
                      onSubmitEditing={handleSendComment}
                    />
                    <RNAnimated.View
                      style={{
                        position: 'absolute',
                        right: 12,
                        top: 14,
                        opacity: isGuest ? 0.4 : sendBtnAnim,
                        transform: [{ scale: isGuest ? 1 : sendBtnAnim.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }],
                      }}
                      pointerEvents={!isGuest && commentText.trim().length > 0 ? 'auto' : 'none'}
                    >
                      <TouchableOpacity
                        onPress={handleSendComment}
                        activeOpacity={isGuest ? 1 : 0.7}
                        disabled={isGuest || commentText.trim().length === 0}
                      >
                        <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
                          <Ionicons name="arrow-up" size={18} color="#000" />
                        </View>
                      </TouchableOpacity>
                    </RNAnimated.View>
                  </View>
                  {isGuest && (
                    <Text style={{ color: '#aaa', fontSize: 12, marginTop: 6 }}>
                      Faça login ou crie uma conta para comentar.
                    </Text>
                  )}
                </RNAnimated.View>
              </RNAnimated.View>
            </View>
          </View>
        </Modal>
      )}
      </View>

      {/* Modal: Requisito de Tags para usar o fogo */}
      <Modal
        visible={showTagsRequirementModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowTagsRequirementModal(false)}
      >
        <View style={styles.tagsReqModalOverlay}>
          <View style={styles.tagsReqModalCard}>
            <View style={styles.tagsReqHeader}>
              <TouchableOpacity
                style={styles.tagsReqCloseIcon}
                onPress={() => setShowTagsRequirementModal(false)}
                accessibilityRole="button"
                accessibilityLabel="Fechar"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close" size={22} color="#F5F5F5" />
              </TouchableOpacity>
              <View style={{ flex: 1, alignItems: 'center' }}>
                <Text style={styles.tagsReqTitle}>Complete seu perfil</Text>
              </View>
              {/* Placeholder para balancear o centro (mesma largura do ícone) */}
              <View style={{ width: 34 }} />
            </View>
            <Text style={styles.tagsReqDesc}>
              {missingTagsHint || 'Para usar o fogo de interesse, defina 2 tags no seu perfil: Cargo e Interesse.'}
            </Text>
            <View style={styles.tagsReqButtonsRow}>
              <TouchableOpacity
                style={styles.tagsReqPrimaryBtn}
                onPress={() => {
                  setShowTagsRequirementModal(false);
                  router.push('/(tabs)/profile');
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Ionicons name="person" size={18} color="#0F0F0F" />
                  <Text style={styles.tagsReqPrimaryText}>Ir para o meu perfil</Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal de Planos */}
      {showPlansModal && (
        <RNAnimated.View style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: '#1E1E1E',
          zIndex: 20000,
          transform: [{
            translateX: plansModalAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [400, 0],
            }),
          }],
        }} {...edgeSwipeResponder.panHandlers}>
          <PlansScreen onBackPress={() => {
            // Tab bar volta imediatamente
            DeviceEventEmitter.emit('overlayActiveChanged', false);
            RNAnimated.timing(plansModalAnim, {
              toValue: 0,
              duration: 350,
              useNativeDriver: true,
              easing: Easing.in(Easing.ease),
            }).start(() => setShowPlansModal(false));
          }} />
        </RNAnimated.View>
      )}

      {/* Modal de Vagas */}
      {showVagasModal && (
        <RNAnimated.View style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: '#1E1E1E',
          zIndex: 20000,
          transform: [{
            translateX: vagasModalAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [400, 0],
            }),
          }],
        }} {...edgeSwipeResponder.panHandlers}>
          <VagasScreen onBackPress={() => {
            DeviceEventEmitter.emit('overlayActiveChanged', false);
            RNAnimated.timing(vagasModalAnim, {
              toValue: 0,
              duration: 350,
              useNativeDriver: true,
              easing: Easing.in(Easing.ease),
            }).start(() => setShowVagasModal(false));
          }} />
        </RNAnimated.View>
      )}

      {/* Modal informativo após usar o fogo e redirecionar para Vagas */}
      <Modal
        visible={showFireRedirectInfo}
        transparent
        animationType="fade"
        onRequestClose={() => setShowFireRedirectInfo(false)}
      >
        <View style={styles.fireInfoOverlay}>
          <View style={styles.fireInfoCard}>
            <Text style={styles.fireInfoText}>
              Agora essa oportunidade pode ser encontrada no menu de Vagas
            </Text>
            <TouchableOpacity
              style={styles.fireInfoCloseButton}
              onPress={() => setShowFireRedirectInfo(false)}
              accessibilityRole="button"
              accessibilityLabel="Fechar"
            >
              <Text style={styles.fireInfoCloseText}>Fechar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal de Configurações */}
      {showSettingsModal && (
        <RNAnimated.View style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: '#1E1E1E',
          zIndex: 20000,
          transform: [{
            translateX: settingsModalAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [400, 0],
            }),
          }],
        }} {...edgeSwipeResponder.panHandlers}>
          <SettingsScreen 
            onBackPress={() => {
              // Fechar completamente configs -> liberar tab bar
              DeviceEventEmitter.emit('overlayActiveChanged', false);
              RNAnimated.timing(settingsModalAnim, {
                toValue: 0,
                duration: 350,
                useNativeDriver: true,
                easing: Easing.in(Easing.ease),
              }).start(() => setShowSettingsModal(false));
            }}
            onOpenChangePassword={() => {
              setShowChangePasswordModal(true);
              changePasswordModalAnim.setValue(0);
              
              // já está escondido pela Configurações, mas manter consistência
              DeviceEventEmitter.emit('overlayActiveChanged', true);
              RNAnimated.timing(changePasswordModalAnim, {
                toValue: 1,
                duration: 350,
                useNativeDriver: true,
                easing: Easing.out(Easing.ease),
              }).start();
            }}
            onOpenSupport={() => {
              setShowSupportModal(true);
              supportModalAnim.setValue(0);
              
              DeviceEventEmitter.emit('overlayActiveChanged', true);
              RNAnimated.timing(supportModalAnim, {
                toValue: 1,
                duration: 350,
                useNativeDriver: true,
                easing: Easing.out(Easing.ease),
              }).start();
            }}
            onOpenDeleteAccount={() => {
              setShowDeleteAccountModal(true);
              deleteAccountModalAnim.setValue(0);
              
              DeviceEventEmitter.emit('overlayActiveChanged', true);
              RNAnimated.timing(deleteAccountModalAnim, {
                toValue: 1,
                duration: 350,
                useNativeDriver: true,
                easing: Easing.out(Easing.ease),
              }).start();
            }}
          />
        </RNAnimated.View>
      )}

      {/* Overlay interno: Trocar senha */}
      {showChangePasswordModal && (
        <RNAnimated.View style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: '#1E1E1E',
          zIndex: 21000,
          transform: [{
            translateX: changePasswordModalAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [400, 0],
            }),
          }],
        }} {...edgeSwipeResponder.panHandlers}>
          <ChangePasswordFromSettingsScreen onBackPress={() => {
            RNAnimated.timing(changePasswordModalAnim, {
              toValue: 0,
              duration: 350,
              useNativeDriver: true,
              easing: Easing.in(Easing.ease),
            }).start(() => setShowChangePasswordModal(false));
          }} />
        </RNAnimated.View>
      )}

      {/* Overlay interno: Suporte */}
      {showSupportModal && (
        <RNAnimated.View style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: '#1E1E1E',
          zIndex: 21000,
          transform: [{
            translateX: supportModalAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [400, 0],
            }),
          }],
        }} {...edgeSwipeResponder.panHandlers}>
          <SupportScreen onBackPress={() => {
            RNAnimated.timing(supportModalAnim, {
              toValue: 0,
              duration: 350,
              useNativeDriver: true,
              easing: Easing.in(Easing.ease),
            }).start(() => setShowSupportModal(false));
          }} />
        </RNAnimated.View>
      )}

      {/* Overlay interno: Excluir conta */}
      {showDeleteAccountModal && (
        <RNAnimated.View style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: '#1E1E1E',
          zIndex: 21000,
          transform: [{
            translateX: deleteAccountModalAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [400, 0],
            }),
          }],
        }} {...edgeSwipeResponder.panHandlers}>
          <DeleteAccountScreen onBackPress={() => {
            RNAnimated.timing(deleteAccountModalAnim, {
              toValue: 0,
              duration: 350,
              useNativeDriver: true,
              easing: Easing.in(Easing.ease),
            }).start(() => setShowDeleteAccountModal(false));
          }} />
        </RNAnimated.View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1E1E',
    paddingTop: 96, 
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerAbsolute: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start', 
    height: 108, 
    width: '100%',
    backgroundColor: '#1E1E1E',
    zIndex: 300,
  },
  scrollContent: {
    paddingBottom: 12,
    paddingHorizontal: 0,
  },
  post: {
    marginBottom: 8, 
    backgroundColor: '#2A2A2A',
    paddingTop: 16,
    paddingBottom: 12,
    paddingHorizontal: 16,
    marginHorizontal: 0,
    width: '100%',
    alignSelf: 'stretch',
  },
  firstPost: {
    marginTop: 8, 
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start', 
    marginBottom: 8,
  },
  avatar: {
    marginRight: 5,
    marginTop: 0, 
  },
  avatarImage: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginRight: 5,
    marginTop: 0,
    overflow: 'hidden',
  },
  name: {
    fontWeight: 'bold',
    color: '#fff',
    fontSize: 16,
  },
  timestamp: {
    fontSize: 12,
    color: '#aaa',
    marginBottom: 8, 
  },
  content: {
    color: '#fff',
    marginBottom: 8, 
    paddingLeft: 5, 
  },
  postImage: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 0, 
    alignSelf: 'stretch',
  },
  fireInfoOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    zIndex: 30000,
  },
  fireInfoCard: {
    width: '100%',
    backgroundColor: '#232323',
    borderRadius: 12,
    paddingVertical: 18,
    paddingHorizontal: 16,
  },
  fireInfoText: {
    color: '#FFFFFF',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 14,
  },
  fireInfoCloseButton: {
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 18,
  },
  fireInfoCloseText: {
    color: '#000000',
    fontSize: 15,
    fontWeight: '600',
  },
  likeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 6,
    gap: 8,
  },
  likeCount: {
    color: '#fff',
    fontWeight: '700',
  },
  postActionsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  postTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginLeft: 'auto',
  },
  postTagChip: {
    backgroundColor: '#E76F51',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  postTagChipWhite: {
    backgroundColor: '#FFFFFF',
  },
  postTagChipText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  postTagChipTextDark: {
    color: '#111',
    fontSize: 12,
    fontWeight: '600',
  },
  actionButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionButtonSpacing: {
    marginLeft: 12,
  },
  closeButton: {
    position: 'absolute',
    top: 20,
    left: 0,
    right: 0,
    zIndex: 10,
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#fff',
    fontSize: 36,
    fontWeight: 'bold',
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 20,
    width: 44,
    height: 44,
    textAlign: 'center',
    lineHeight: 44,
  },
  menuFullScreen: {
    flex: 1,
    backgroundColor: '#1E1E1E',
    zIndex: 9999, 
    elevation: 9999, 
  },
  menuTitle: {
    color: '#fff',
    fontSize: 24,
    marginBottom: 24,
    fontWeight: 'bold',
  },
  menuBoxFull: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 0,
    width: '100%',
    backgroundColor: '#1E1E1E',
  },
  menuItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    paddingHorizontal: 32,
  },
  menuItem: {
    paddingVertical: 14,
    width: '100%',
    alignItems: 'flex-start',
    backgroundColor: 'transparent',
  },
  menuItemIcon: {
    marginRight: 16,
  },
  menuItemText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '500',
  },
  menuItemSeparator: {
    width: '80%',
    alignSelf: 'center',
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    marginVertical: 0,
  },
  menuIconMargin: {
    marginTop: 68,
    marginLeft: 24, 
    marginBottom: 16,
  },
  notificationIconMargin: {
    marginTop: 68, 
    marginRight: 24, 
    marginBottom: 16,
  },
  commentsModalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'transparent',
  },
  commentsBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  commentsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    paddingTop: 6,
    marginBottom: 8,
  },
  commentsTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    alignSelf: 'center',
  },
  commentsSeparator: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    width: '100%',
    marginTop: 12,
    marginBottom: 8,
  },
  commentItemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 8,
  },
  commentAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    marginRight: 8,
    overflow: 'hidden',
  },
  commentInputAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 8,
    overflow: 'hidden',
  },
  commentUserName: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
    maxWidth: '70%'
  },
  commentDot: {
    color: '#777',
    fontSize: 12,
  },
  commentTime: {
    color: '#999',
    fontSize: 12,
  },
  commentText: {
    color: '#ddd',
    marginTop: 2,
    fontSize: 14,
  },
  commentInputSection: {
    backgroundColor: '#1E1E1E',
    paddingHorizontal: 16,
    paddingBottom: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  commentInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    position: 'relative',
    paddingTop: 8,
    marginBottom: 0,
  },
  commentInput: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    paddingHorizontal: 12,
    paddingRight: 44,
    backgroundColor: '#2E2E2E',
    color: '#fff',
  },
  feedEnd: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  feedEndText: {
    color: '#aaa',
    fontSize: 14,
  },
  refreshOverlay: {
    position: 'absolute',
    top: 96,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 5,
  },
  refreshHeader: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 0,
    overflow: 'visible',
  },
  // Estilo do ícone custom removido
  userTypeBadge: {
    backgroundColor: '#3A3A3A',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  userTypeBadgeText: {
    color: '#CCCCCC',
    fontSize: 12,
    fontWeight: '400',
  },
  // Modal: requisito de tags para usar o fogo de interesse
  tagsReqModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  tagsReqModalCard: {
    width: '86%',
    maxWidth: 520,
    backgroundColor: '#1E1E1E',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  tagsReqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a2a',
  },
  tagsReqCloseIcon: {
    padding: 6,
    borderRadius: 16,
    backgroundColor: 'transparent',
  },
  tagsReqTitle: {
    color: '#F5F5F5',
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  tagsReqDesc: {
    color: 'rgba(245,245,245,0.8)',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
  },
  tagsReqButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  tagsReqPrimaryBtn: {
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginHorizontal: 6,
  },
  tagsReqPrimaryText: {
    color: '#0F0F0F',
    fontWeight: '700',
    fontSize: 14,
  },
  tagsReqSecondaryBtn: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#3A3A3A',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginHorizontal: 6,
  },
  tagsReqSecondaryText: {
    color: '#F5F5F5',
    fontWeight: '700',
    fontSize: 14,
  },
});

function relativeTime(isoDate: string) {
  const now = Date.now();
  const t = new Date(isoDate).getTime();
  const diff = Math.max(0, Math.floor((now - t) / 1000));
  if (diff < 5) return 'agora';
  if (diff < 60) return `${diff}s`;
  const m = Math.floor(diff / 60);
  if (m < 60) return `${m}min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  return `${d}d`;
}

function formatUserType(value?: string | null) {
  if (!value) return '';
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
}

type PostTag = { label: string; type: 'role' | 'interest' };
function getPostTags(tags?: string[] | null): PostTag[] {
  if (!Array.isArray(tags)) return [];

  let roleLabel: string | null = null;
  let interestLabel: string | null = null;

  tags.forEach((raw) => {
    if (!raw) return;
    const tag = String(raw).trim();
    if (!tag) return;
    const upper = tag.toUpperCase();

    if (upper.startsWith('ROLE:')) {
      const value = upper.replace('ROLE:', '').trim();
      if (ROLE_TAG_LABELS[value]) {
        roleLabel = ROLE_TAG_LABELS[value];
      }
      return;
    }

    if (upper.startsWith('INTEREST:')) {
      const value = upper.replace('INTEREST:', '').trim();
      if (INTEREST_TAG_LABELS[value]) {
        interestLabel = INTEREST_TAG_LABELS[value];
      }
      return;
    }

    // Fallback: tag already stored as label text
    const roleMatch = Object.values(ROLE_TAG_LABELS).find(
      (label) => label.toUpperCase() === upper
    );
    if (roleMatch) {
      roleLabel = roleMatch;
      return;
    }

    const interestMatch = Object.values(INTEREST_TAG_LABELS).find(
      (label) => label.toUpperCase() === upper
    );
    if (interestMatch) {
      interestLabel = interestMatch;
    }
  });

  const result: PostTag[] = [];
  if (roleLabel) result.push({ label: roleLabel, type: 'role' });
  if (interestLabel) result.push({ label: interestLabel, type: 'interest' });
  return result;
}
