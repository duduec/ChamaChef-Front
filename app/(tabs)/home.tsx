import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import axios from 'axios';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Modal,
  RefreshControl,
  Animated as RNAnimated,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

interface Post {
  id: string;
  caption: string;
  imageUrl: string | null;
  createdAt: string;
  user: {
    name: string;
  };
}

export default function HomeScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const params = useLocalSearchParams();
  const [posts, setPosts] = useState<Post[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [menuAnim] = useState(new RNAnimated.Value(0)); // 0: menu, 1: more-vertical
  const [modalAnim] = useState(new RNAnimated.Value(0)); // 0: fora da tela, 1: visível
  const [notifModalAnim] = useState(new RNAnimated.Value(0)); // 0: fora da tela, 1: visível
  const [notificationModalAnim] = useState(new RNAnimated.Value(0)); // 0: fora da tela, 1: visível
  const scrollRef = React.useRef<ScrollView>(null);
  // Estado auxiliar para controlar a montagem do Modal
  const [showModal, setShowModal] = useState(false);
  // Novo: controla o estado de "menu aberto" real (após animação do modal)
  const [menuActive, setMenuActive] = useState(false);
  const [showNotifModal, setShowNotifModal] = useState(false);
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [notifShakeAnim] = useState(new RNAnimated.Value(0));
  const notifBadaloAnim = React.useRef(new RNAnimated.Value(0)).current;

  // Estado para cor do sino
  const [bellColor, setBellColor] = useState('#fff');

  const [userLikes, setUserLikes] = useState<{ [postId: string]: boolean }>({});
  const [likeCounts, setLikeCounts] = useState<{ [postId: string]: number }>({});
  const [likeAnims, setLikeAnims] = useState<{ [postId: string]: Animated.Value }>({});

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    try {
      const response = await axios.get('http://192.168.0.142:3333/api/posts');
      setPosts(response.data);
    } catch (error) {
      console.error('Erro ao carregar posts:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  useEffect(() => {
    // Inicializa o contador de likes para cada post (agora: 0)
    const initialCounts: { [postId: string]: number } = {};
    posts.forEach(post => {
      initialCounts[post.id] = likeCounts[post.id] ?? 0;
    });
    setLikeCounts(initialCounts);
  }, [posts]);

  useEffect(() => {
    // Inicializa animações para cada post
    const anims: { [postId: string]: Animated.Value } = {};
    posts.forEach(post => {
      anims[post.id] = likeAnims[post.id] || new Animated.Value(1);
    });
    setLikeAnims(anims);
  }, [posts]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ y: 0, animated: true });
    }
    const minTime = new Promise(resolve => setTimeout(resolve, 2000));
    const fetchPromise = fetchPosts();
    Promise.all([minTime, fetchPromise]).then(() => {
      setRefreshing(false);
    });
  }, [fetchPosts]);

  // Ao abrir o menu: anima modal, depois anima menu
  const handleMenuPress = () => {
    setShowModal(true);
    modalAnim.setValue(0);
    RNAnimated.timing(modalAnim, {
      toValue: 1,
      duration: 350,
      useNativeDriver: true,
      easing: Easing.out(Easing.ease),
    }).start(() => {
      setMenuActive(true);
      RNAnimated.timing(menuAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: false,
        easing: Easing.out(Easing.ease),
      }).start();
    });
  };

  // Ao fechar: anima menu, depois anima modal
  const handleCloseMenu = () => {
    RNAnimated.timing(menuAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: false,
      easing: Easing.out(Easing.ease),
    }).start(() => {
      setMenuActive(false);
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
    // Feather bell: badalo em (12, 20) no viewBox 24x24
    const left = (size * 12) / 24 - 2; // cx - r
    const top = (size * 20) / 24 - 2;  // cy - r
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
      }, 80); // pequeno delay para não cortar a animação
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
    const data = date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
    const hora = date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', hour12: false });
    return `${data} às ${hora}`;
  }

  const handleLike = (postId: string) => {
    setUserLikes(prev => {
      const alreadyLiked = prev[postId];
      setLikeCounts(counts => ({
        ...counts,
        [postId]: counts[postId] + (alreadyLiked ? -1 : 1),
      }));
      // Animação pop
      if (likeAnims[postId]) {
        Animated.sequence([
          Animated.timing(likeAnims[postId], { toValue: 1.3, duration: 120, useNativeDriver: true }),
          Animated.timing(likeAnims[postId], { toValue: 1, duration: 120, useNativeDriver: true }),
        ]).start();
      }
      return { ...prev, [postId]: !alreadyLiked };
    });
  };

  return (
    <View style={styles.container}>
      {/* Header sempre visível, acima de tudo */}
      <View style={styles.headerAbsolute}>
        <TouchableOpacity
          onPress={handleMenuPress}
          style={[{ zIndex: 10 }, styles.menuIconMargin]}
        >
          <AnimatedMenuIcon progress={menuAnim} color="#fff" size={24} highlight={menuActive} />
        </TouchableOpacity>
        {/* Só mostra o ícone de notificações quando o menu não está aberto */}
        {!menuActive && (
          <TouchableOpacity style={styles.notificationIconMargin} onPress={handleOpenNotificationModal}>
            <Feather name="bell" size={24} color="#fff" />
          </TouchableOpacity>
        )}
      </View>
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
              {/* Header do menu dentro do Modal */}
              <View style={styles.headerAbsolute}>
                <TouchableOpacity
                  onPress={handleCloseMenu}
                  style={[{ zIndex: 10 }, styles.menuIconMargin]}
                >
                  <AnimatedMenuIcon progress={menuAnim} color="#fff" size={28} highlight={menuActive} />
                </TouchableOpacity>
              </View>
              {/* Título logo abaixo do headerAbsolute, com espaçamento absoluto */}
              <View style={{ width: '100%', alignItems: 'center', position: 'absolute', top: 96 + 12, left: 0, right: 0, zIndex: 1 }}>
                <Text style={styles.menuTitle}>Menu</Text>
              </View>
              {/* Itens do menu */}
              <View style={[styles.menuBoxFull, { paddingTop: 96 + 56 }]}>
                <TouchableOpacity style={styles.menuItem}>
                  <View style={styles.menuItemRow}>
                    <Feather name="briefcase" size={22} color="#fff" style={styles.menuItemIcon} />
                    <Text style={styles.menuItemText}>Vagas</Text>
                  </View>
                </TouchableOpacity>
                <View style={styles.menuItemSeparator} />
                <TouchableOpacity style={styles.menuItem}>
                  <View style={styles.menuItemRow}>
                    <Feather name="credit-card" size={22} color="#fff" style={styles.menuItemIcon} />
                    <Text style={styles.menuItemText}>Planos</Text>
                  </View>
                </TouchableOpacity>
                <View style={styles.menuItemSeparator} />
                <TouchableOpacity style={styles.menuItem}>
                  <View style={styles.menuItemRow}>
                    <Feather name="settings" size={22} color="#fff" style={styles.menuItemIcon} />
                    <Text style={styles.menuItemText}>Configurações</Text>
                  </View>
                </TouchableOpacity>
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
      {/* Modal de Notificações animado, deslizando da direita para a esquerda */}
      {showNotificationModal && (
        <Modal visible={true} transparent animationType="none" onRequestClose={handleCloseNotificationModal}>
          <RNAnimated.View
            style={{
              flex: 1,
              backgroundColor: '#1E1E1E',
              transform: [
                {
                  translateX: notificationModalAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [400, 0],
                  }),
                },
              ],
              zIndex: 9999,
            }}
          >
            {/* Header do modal de notificações, com ícone bell customizado animado maior */}
            <View style={styles.headerAbsolute}>
              <View style={{ flex: 1 }} />
              <TouchableOpacity
                onPress={handleCloseNotificationModal}
                style={styles.notificationIconMargin}
              >
                <BellAnimated
                  size={28}
                  color={bellColor}
                  badaloTranslateX={notifBadaloAnim.interpolate({ inputRange: [-1, 0, 1], outputRange: [-3, 0, 3] })}
                />
              </TouchableOpacity>
            </View>
            {/* Conteúdo do modal de notificações */}
            <View style={{ width: '100%', alignItems: 'center', position: 'absolute', top: 96 + 12, left: 0, right: 0, zIndex: 1 }}>
              <Text style={styles.menuTitle}>Notificações</Text>
            </View>
            <View style={[styles.menuBoxFull, { paddingTop: 96 + 56, alignItems: 'center', justifyContent: 'center' }]}> 
              <Text style={{ color: '#fff', fontSize: 18, opacity: 0.7 }}>notificações adicionadas futuramente...</Text>
            </View>
          </RNAnimated.View>
        </Modal>
      )}
      <TouchableOpacity style={styles.closeButton} onPress={() => router.replace('/')}>
        <Text style={styles.closeButtonText}>×</Text>
      </TouchableOpacity>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#fff"
            colors={["#fff"]}
          />
        }
        scrollEnabled={!showModal}
      >
        {posts.map((post, idx) => {
          const isFirst = idx === 0;
          const onlyImage = !!post.imageUrl && (!post.caption || post.caption.trim() === '');
          return (
            <View style={[styles.post, isFirst ? styles.firstPost : null]} key={post.id}>
              <View style={styles.postHeader}>
                <Ionicons name="person-circle-outline" size={36} color="#ccc" style={styles.avatar} />
                <View>
                  <Text style={styles.name}>{post.user?.name || 'Anônimo'}</Text>
                  <Text style={styles.timestamp}>
                    {formatFullDate(post.createdAt)}
                  </Text>
                </View>
              </View>

              {!!post.caption && (
                <Text style={[
                  styles.content,
                  post.imageUrl ? { marginBottom: 18 } : { marginBottom: 8 }
                ]}>
                  {post.caption}
                </Text>
              )}

              {post.imageUrl && (
                <View style={{ marginHorizontal: -16 }}>
                  <Image
                    source={{ uri: `http://192.168.0.142:3333${post.imageUrl}` }}
                    style={[
                      styles.postImage,
                      { marginTop: 0, marginBottom: 8 } // sempre 8 independentemente de onlyImage
                    ]}
                  />
                </View>
              )}

              {/* Botão de curtida alinhado à esquerda, com espaçamento maior abaixo da imagem */}
              <TouchableOpacity
                style={[
                  styles.likeRow,
                  {
                    marginTop: 10, // mesma margem para todos os tipos de post
                    alignSelf: 'flex-start',
                  },
                ]}
                activeOpacity={0.7}
                onPress={() => handleLike(post.id)}
              >
                <View style={{ position: 'relative', width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}>
                  {/* Coração animado */}
                  <Animated.View style={{ transform: [{ scale: likeAnims[post.id] || 1 }] }}>
                    <MaterialCommunityIcons
                      name={userLikes[post.id] ? "heart" : "heart-outline"}
                      size={24}
                      color={userLikes[post.id] ? "#E76F51" : "#fff"}
                    />
                  </Animated.View>
                </View>
                <Text style={styles.likeCount}>{likeCounts[post.id] ?? 0}</Text>
              </TouchableOpacity>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1E1E',
    paddingTop: 96, // Igual à altura do headerAbsolute
    // Removido paddingHorizontal para os posts ocuparem toda a largura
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
    alignItems: 'flex-start', // Alinha os ícones ao topo do retângulo
    height: 108, // aumentado para acomodar marginTop dos ícones
    width: '100%',
    backgroundColor: '#1E1E1E',
    zIndex: 300,
    // Removido paddingTop e paddingHorizontal para controle manual das margens dos ícones
  },
  scrollContent: {
    paddingBottom: 100,
    paddingHorizontal: 0,
  },
  post: {
    marginBottom: 18, // margem inferior um pouco maior
    backgroundColor: '#2A2A2A',
    padding: 16,
    marginHorizontal: 0,
    width: '100%',
    alignSelf: 'stretch',
  },
  firstPost: {
    marginTop: 18, // margem superior maior para o primeiro post
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start', // garante alinhamento ao topo
    marginBottom: 8,
  },
  avatar: {
    marginRight: 10,
    marginTop: 0, // garante alinhamento ao topo
  },
  name: {
    fontWeight: 'bold',
    color: '#fff',
    fontSize: 16, // diminuído
  },
  timestamp: {
    fontSize: 12,
    color: '#aaa',
    marginBottom: 8, // margem padrão após a data
  },
  content: {
    color: '#fff',
    marginBottom: 8, // já está igual imagem
    paddingLeft: 5, // legenda dos posts começa mais para a direita, mas com margem menor
  },
  postImage: {
    width: '100%',
    aspectRatio: 1, // 1x1 quadrado
    borderRadius: 0, // Sem borda arredondada para preencher totalmente
    resizeMode: 'cover',
    alignSelf: 'stretch',
  },
  likeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10, // mesma margem para todos os tipos de post
  },
  likeCount: {
    color: '#fff',
    marginLeft: 2, // margem menor entre o ícone e o contador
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
    zIndex: 9999, // Garante que cobre tudo, inclusive a tab bar
    elevation: 9999, // Para Android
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
    marginTop: 68, // Aumenta ainda mais a margem superior
    marginLeft: 24, // Aumenta a margem esquerda
    marginBottom: 16,
  },
  notificationIconMargin: {
    marginTop: 68, // igual à margem superior do menu
    marginRight: 24, // igual à margem esquerda do menu
    marginBottom: 16,
  },
});
