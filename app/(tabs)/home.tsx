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
  const [userFires, setUserFires] = useState<{ [postId: string]: boolean }>({});
  const [fireCounts, setFireCounts] = useState<{ [postId: string]: number }>({});
  const [fireAnims, setFireAnims] = useState<{ [postId: string]: Animated.Value }>({});

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    try {
      const response = await axios.get('http://10.1.143.228:3333/api/posts');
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
    // Inicializa o contador de fogo para cada post (agora: 0)
    const initialFireCounts: { [postId: string]: number } = {};
    posts.forEach(post => {
      initialFireCounts[post.id] = fireCounts[post.id] ?? 0;
    });
    setFireCounts(initialFireCounts);
  }, [posts]);

  useEffect(() => {
    // Inicializa animações para cada post
    const anims: { [postId: string]: Animated.Value } = {};
    posts.forEach(post => {
      anims[post.id] = likeAnims[post.id] || new Animated.Value(1);
    });
    setLikeAnims(anims);
    // Inicializa animações de fogo
    const fireAnimObjs: { [postId: string]: Animated.Value } = {};
    posts.forEach(post => {
      fireAnimObjs[post.id] = fireAnims[post.id] || new Animated.Value(1);
    });
    setFireAnims(fireAnimObjs);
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
      setTimeout(() => setMenuActive(false), 0);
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

  const handleFire = (postId: string) => {
    setUserFires(prev => {
      const alreadyFired = prev[postId];
      setFireCounts(counts => ({
        ...counts,
        [postId]: counts[postId] + (alreadyFired ? -1 : 1),
      }));
      // Animação pop
      if (fireAnims[postId]) {
        Animated.sequence([
          Animated.timing(fireAnims[postId], { toValue: 1.3, duration: 120, useNativeDriver: true }),
          Animated.timing(fireAnims[postId], { toValue: 1, duration: 120, useNativeDriver: true }),
        ]).start();
      }
      return { ...prev, [postId]: !alreadyFired };
    });
  };

  useEffect(() => {
    setMenuActive(false); // OK aqui
    // Não tente atualizar estado após desmontar
    return () => {};
  }, []);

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
                    source={{ uri: `http://10.1.143.228:3333${post.imageUrl}` }}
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
                <Text style={[styles.likeCount, { minWidth: 24, textAlign: 'center', marginLeft: -6 }]}>{likeCounts[post.id] ?? 0}</Text>
                {/* Botão de fogo com animação */}
                <TouchableOpacity
                  onPress={() => handleFire(post.id)}
                  activeOpacity={0.7}
                  style={{ flexDirection: 'row', alignItems: 'center', marginLeft: 6 }}
                >
                  <Animated.View style={{ transform: [{ scale: fireAnims[post.id] || 1 }], width: 32, alignItems: 'center', justifyContent: 'center' }}>
                    {userFires[post.id] ? (
                      // Interesse-2 (preenchido)
                      <Svg width={40} height={40} viewBox="0 0 36 35" fill="none">
                        <Path d="M21.5923 14.5837C21.5923 13.4294 23.1354 13.1234 23.5448 14.2035C24.535 16.8161 25.2566 19.1533 25.2566 20.4169C25.2566 24.444 21.9755 27.7086 17.928 27.7086C13.8805 27.7086 10.5994 24.444 10.5994 20.4169C10.5994 19.0593 11.4323 16.4625 12.5364 13.6164C13.9668 9.9294 14.682 8.08593 15.5648 7.98663C15.8473 7.95486 16.1555 8.01198 16.4075 8.14284C17.1951 8.55177 17.1951 10.5624 17.1951 14.5837C17.1951 15.7918 18.1795 16.7712 19.3937 16.7712C20.608 16.7712 21.5923 15.7918 21.5923 14.5837Z" stroke="#E76F51" strokeWidth={2}/>
                        <Path d="M16.4623 27.7084L16.0826 26.7639C15.4118 25.0955 15.6942 23.195 16.8209 21.7937V21.7937C17.3896 21.0864 18.4665 21.0864 19.0351 21.7937V21.7937C20.1619 23.195 20.4442 25.0955 19.7735 26.7639L19.3937 27.7084" stroke="#E76F51" strokeWidth={2}/>
                        <Path d="M13.5655 14.5498C13.8092 14.722 14.3591 15.1266 14.5552 15.301C14.7323 15.4585 14.7937 15.6766 14.8735 15.8503C14.8938 15.8945 14.9238 15.9368 14.9314 15.9303C15.0798 15.8031 14.8956 15.5477 14.8668 15.5042C14.7839 15.3789 14.7946 15.8787 14.7367 16.2614C14.6867 16.5915 14.6063 16.8476 14.52 17.1722C14.3598 17.7749 14.1154 18.3508 13.9924 18.5678C13.8185 18.875 13.7537 19.0595 13.6381 19.1902C13.5519 19.2878 13.6808 18.8877 13.7027 18.6709C13.7249 18.4517 13.7676 18.2805 13.8183 18.1068C13.8307 18.0644 13.8257 18.0203 13.8257 18.0554C13.8257 18.3663 13.7823 18.539 13.7392 18.7127C13.7281 18.7573 13.7103 18.7992 13.7172 18.7999C13.8684 18.8141 13.8543 18.4401 13.941 18.2298C14.0496 17.9665 14.0712 17.6013 14.0931 17.3986C14.1264 17.0901 14.216 16.7773 14.252 16.5099C14.3071 16.1004 14.3314 15.8665 14.3461 15.656C14.3689 15.3309 14.2308 16.1536 14.1369 16.3273C14.0923 16.4098 14.043 16.501 13.9707 16.5446C13.8265 16.6317 13.8838 16.1554 13.8619 15.9097C13.8527 15.8066 13.8257 15.5638 13.8185 15.2817C13.8164 15.1996 13.7971 15.2429 13.7825 15.2864C13.7088 15.5077 13.5516 15.7633 13.4646 15.937C13.3391 16.1877 12.9609 16.9152 12.7778 17.3249C12.6973 17.5052 12.5974 17.6716 12.5679 17.8384C12.5465 17.9594 12.6399 17.5432 12.669 17.3264C12.7012 17.0859 12.77 16.864 12.8208 16.6396C12.8641 16.4479 12.9002 16.2421 12.958 16.0684C13.036 15.8344 13.189 15.5482 13.2616 15.3745C13.2968 15.2903 13.3339 15.2008 13.3772 15.1787C13.6279 15.0508 13.3052 15.8058 13.2261 16.2757C13.1848 16.5206 13.1317 16.7318 13.1389 16.8621C13.1454 16.9811 13.3477 16.5891 13.4566 16.3939C13.6199 16.1011 13.7528 15.9099 13.8903 15.7214C14.0076 15.5607 14.1284 15.3027 14.2589 15.0063C14.3556 14.7867 14.6046 14.365 14.7865 14.0231C14.928 13.7572 15.0392 13.4959 15.1697 13.2136C15.2812 12.9725 15.3723 12.7439 15.4662 12.5194C15.5425 12.3369 15.6325 12.1653 15.6904 11.9916C15.7526 11.805 15.806 11.6015 15.8279 11.4278C15.8501 11.2517 15.8927 11.081 15.9146 10.7273C15.9322 10.4434 15.9794 10.1269 15.9799 9.88813C15.9801 9.75012 15.721 10.3403 15.4891 10.7675C15.29 11.1345 15.0418 11.7988 14.7672 12.4778C14.543 13.0325 14.4624 13.3918 14.3897 13.667C14.3359 13.8709 14.2741 14.1005 14.2162 14.3249C14.1608 14.5397 14.0573 14.7658 14.0354 14.9395C14.0242 15.0279 13.9848 15.1132 13.9775 15.1496C13.9385 15.3424 14.1431 14.7675 14.2659 14.4576C14.5462 13.7499 14.707 13.5679 14.8228 13.3794C14.9281 13.208 15.0106 13.0327 15.1624 12.859C15.1997 12.8162 15.2274 12.7725 15.2493 12.7718C15.4153 12.7669 15.3289 13.1611 15.3508 13.6011C15.3707 14.0001 15.4156 14.4041 15.4375 15.0316C15.449 15.3605 15.5024 15.5898 15.5243 15.7635C15.55 15.9674 15.5891 16.197 15.611 16.4427C15.6162 16.5012 15.6325 16.544 15.6542 16.5231C15.8649 16.3208 15.7626 15.9246 15.7845 15.5991C15.8038 15.3127 15.8641 14.9141 15.8569 14.5019C15.8547 14.3757 15.8355 14.4188 15.8209 14.4696C15.7619 14.6757 15.7487 14.8811 15.6405 15.3142C15.5399 15.7168 15.302 16.3375 15.1921 16.7391C15.0715 17.1796 14.8813 17.6855 14.7803 17.9821C14.6688 18.3094 14.6063 18.539 14.5343 18.7199C14.4507 18.9299 14.4476 19.1462 14.4257 19.3559C14.4204 19.4071 14.4042 19.4498 14.3969 19.4433C14.2725 19.3336 14.4329 19.1046 14.476 18.9309C14.5259 18.73 14.5482 18.4974 14.5558 17.3877C14.5574 17.1524 14.5343 17.1095 14.5127 17.1089C14.3527 17.1041 14.3609 17.44 14.2021 17.8084C14.1102 18.0217 14.0286 18.2354 13.74 18.8122C13.5914 19.1093 13.4935 19.3197 13.3996 19.5294C13.3079 19.7341 13.2046 19.9989 13.06 20.3673C12.9786 20.5746 12.9296 20.7509 12.8789 20.9246C12.8545 21.0079 12.8572 21.0983 12.8355 21.1419C12.7771 21.2594 12.7848 20.6963 12.7488 20.4202C12.7075 20.1036 12.698 19.7568 12.662 19.4446C12.6131 19.0201 12.7124 18.8873 12.7269 18.8437C12.77 18.7142 12.626 19.1462 12.5681 19.435C12.5184 19.6832 12.4812 19.9694 12.438 20.2305C12.4014 20.4523 12.3511 20.7067 12.3151 20.9461C12.273 21.2261 12.2643 21.5732 12.2643 21.8633C12.2643 22.2808 12.1923 21.1872 12.1344 20.9406C12.0572 20.6117 12.0475 20.0622 12.105 19.7258C12.1119 19.6853 12.1767 19.6823 12.1989 19.7035C12.3417 19.8408 12.293 20.1003 12.3149 20.526C12.3266 20.7539 12.3797 20.953 12.4376 21.1558C12.5062 21.3961 12.5098 21.6036 12.5606 21.792C12.6098 21.9748 12.6399 22.1821 12.6618 22.3558C12.6893 22.5737 12.7267 22.8327 12.7486 23.1144C12.7642 23.316 12.8568 23.4832 12.9147 23.6569C12.9435 23.7435 12.9869 23.8306 13.0517 23.9028C13.173 24.0379 13.4054 24.0045 13.5715 24.026C13.7849 24.0536 13.8109 24.3506 13.8688 24.5243C13.9267 24.698 13.9701 24.8281 14.0133 24.9075C14.0354 24.9483 14.085 24.9726 14.1071 24.9658C14.2426 24.9247 14.2013 24.656 14.2592 24.4823C14.3186 24.3038 14.4181 24.1355 14.4832 23.9618C14.5569 23.7649 14.6636 23.5717 14.7362 23.398C14.8069 23.2291 14.8518 23.0226 14.9026 22.8342C14.9481 22.6652 14.9819 22.4874 15.0327 22.3137C15.0818 22.1457 15.112 21.9384 15.1628 21.7139C15.203 21.5361 15.2135 21.3598 15.2495 21.1146C15.2663 21.0004 15.2569 20.8134 15.2354 20.739C15.214 20.6646 15.171 20.7075 15.1418 20.7511C15.0263 20.9231 14.9394 21.1699 14.8308 21.3583C14.7354 21.5238 14.6358 21.7337 14.5632 21.9221C14.4973 22.093 14.4476 22.2975 14.44 22.7019C14.4358 22.9256 14.5196 23.1215 14.5988 23.346C14.6645 23.5325 14.7651 23.7001 14.8733 23.8738C14.9905 24.0619 15.0973 24.2205 15.2203 24.3871C15.2811 24.4695 15.3866 24.5102 15.4659 24.5751C15.5453 24.6399 15.5605 24.8559 15.5462 25.1159C15.5322 25.3692 15.3298 25.5216 15.2211 25.6953C15.1714 25.7749 15.1702 25.9406 15.1916 26.1284C15.2155 26.3373 15.5163 26.3032 15.6971 26.3392C15.9031 26.3802 16.1087 26.3032 16.4904 26.3392C17.1536 26.4017 17.6418 26.3322 17.943 26.3106C19.2001 26.22 19.4621 26.2598 19.68 26.2023C19.9077 26.1423 20.0268 25.899 20.2076 25.7832C20.426 25.6434 20.634 25.5086 20.8077 25.3928C20.975 25.2812 21.1544 25.205 21.3281 25.1252C21.5076 25.0428 21.6749 24.9448 21.8486 24.8722C22.0221 24.7996 22.1953 24.7132 22.333 24.5833C22.4746 24.4497 22.6724 24.3376 22.8821 24.1498C23.0466 24.0025 23.2214 23.8033 23.3596 23.6149C23.4725 23.4608 23.5259 23.2681 23.6198 23.0944C23.7107 22.9263 23.7861 22.7477 23.808 22.574C23.8307 22.3945 23.9449 22.2272 24.0175 22.0464C24.0987 21.8443 24.1045 21.463 24.1405 21.0859C24.2052 20.408 24.1912 20.0032 24.148 19.7115C24.1213 19.5304 24.0611 19.2789 24.0251 19.061C23.9962 18.886 23.9024 18.7142 23.8373 18.5405C23.761 18.3368 23.7289 18.107 23.707 17.9333C23.6843 17.7539 23.5988 17.5866 23.548 17.4057C23.491 17.2026 23.4687 17.0228 23.4179 16.8491C23.3682 16.6788 23.3238 16.5023 23.2806 16.3286C23.2375 16.1548 23.2084 15.9819 23.1505 15.8082C23.0762 15.5852 23.0783 15.288 23.0204 15.1143C23.0059 15.0707 22.9916 15.0277 22.9627 15.0128C22.7192 14.8864 22.5292 15.8336 22.4638 16.3542C22.3318 17.4036 22.5284 17.6135 22.5503 17.8739C22.5723 18.1355 22.6151 18.4523 22.637 18.8419C22.6445 18.9743 22.6732 19.7039 22.6661 20.7663C22.6627 21.2743 22.5579 21.4448 22.536 21.6185C22.5128 21.8025 22.3844 21.9653 22.3193 22.139C22.2475 22.3307 22.1242 22.4857 21.98 22.6954C21.8433 22.8942 21.6766 23.0495 21.5029 23.1872C21.322 23.3306 21.1561 23.4832 20.9824 23.6138C20.8156 23.7392 20.6357 23.8163 20.462 23.8742C20.2883 23.9321 20.1153 23.9898 19.9416 24.0477C19.7679 24.1056 19.5948 24.1347 19.3996 24.1707C19.1212 24.222 18.9156 24.25 18.7272 24.3008C18.5582 24.3463 18.3804 24.4088 18.2067 24.4814C18.0378 24.552 17.86 24.597 17.6863 24.6189C17.5978 24.63 17.2693 24.6551 16.8499 24.6336C16.7152 24.6267 16.7454 24.5692 16.7887 24.5185C17.0465 24.2169 17.5399 24.0774 17.7644 23.9976C17.9566 23.9292 18.1185 23.8172 18.3065 23.7302C18.5593 23.6133 18.7257 23.5136 18.9065 23.4266C19.1292 23.3196 19.2895 23.21 19.4632 23.0942C19.6369 22.9784 19.8099 22.863 19.9836 22.6752C20.1299 22.5171 20.287 22.3573 20.4464 22.1836C20.5777 22.0405 20.6201 21.8369 20.6851 21.6632C20.757 21.4714 20.9089 21.3164 20.9887 21.1427C21.0712 20.9632 21.1262 20.8389 21.1336 20.7954C21.1602 20.6378 20.8673 21.0979 20.6789 21.2644C20.4978 21.4244 20.2601 21.6183 20.007 21.8423C19.6678 22.1426 19.4213 22.327 19.1756 22.5148C18.9868 22.6591 18.7855 22.8327 18.5179 23.0064C18.2797 23.161 18.0057 23.4104 17.737 23.5704C17.5524 23.6804 17.3543 23.7729 17.1658 23.8308C16.8194 23.9373 16.2267 23.8458 15.9951 23.7808C15.7462 23.7108 15.518 23.6437 15.3228 23.5639C15.0473 23.4513 14.8388 23.3835 14.6504 23.2677C14.5618 23.2132 14.491 23.1376 14.4405 23.051C14.3422 22.8828 14.3609 22.6609 14.339 22.4152C14.3119 22.1113 14.3314 21.7068 14.3533 21.5331C14.3776 21.3399 14.4615 21.143 14.5554 20.9693C14.6462 20.8012 14.7503 20.6225 14.9741 20.3768C15.1299 20.2058 15.2708 20.0587 15.4154 19.885C15.5414 19.7337 15.4451 19.4949 15.3872 19.3212C15.3306 19.1513 15.315 18.9744 15.3074 18.7288C15.3015 18.537 15.4009 18.3673 15.4735 18.1936C15.5461 18.02 15.6325 17.8468 15.7624 17.7091C15.8244 17.6434 15.8493 17.5428 15.9142 17.4706C16.0354 17.3355 16.2536 17.3402 16.4272 17.3327C16.608 17.3248 16.9171 17.4122 17.2146 17.4482C17.6388 17.4996 17.8149 17.3836 18.2837 17.376C18.5834 17.3712 18.8124 17.4409 19.2021 17.4628C19.465 17.4775 19.7232 17.4704 19.9329 17.4485C20.1586 17.4249 20.4171 17.3836 20.6268 17.3617C20.8138 17.3422 20.9809 17.2821 21.1904 17.2461C21.5407 17.1859 21.7182 17.1954 21.8776 17.2889C22.0352 17.3812 22.0947 17.5849 22.1526 17.7586C22.2136 17.9416 22.1675 18.1487 22.0665 18.3224C21.9653 18.4963 21.8787 18.6691 21.7629 18.8428C21.6488 19.014 21.4025 19.2034 21.1993 19.3635C21.0353 19.4926 20.8239 19.5946 20.6355 19.6673C20.4646 19.7331 20.117 19.7542 19.4896 19.7902C18.4099 19.8522 17.6427 19.7833 17.5562 19.7545C17.3825 19.6966 17.2094 19.6103 17.0717 19.4656C17.0396 19.4319 16.9926 19.422 16.9705 19.3646C16.9133 19.216 16.977 19.0608 17.0418 18.9885C17.1596 18.8574 17.3812 18.9016 17.634 18.8797C18.059 18.8429 18.6675 18.8721 19.036 18.894C19.2775 18.9083 19.5063 18.9588 19.68 19.0599C19.8579 19.1633 19.9834 19.3344 20.042 19.4934C20.107 19.67 20.143 19.7972 20.2078 19.8336C20.4054 19.9446 20.4032 19.3943 20.4611 19.0616C20.4912 18.8888 20.5047 18.6999 20.4976 18.5696C20.4906 18.4423 20.3026 18.8426 20.1153 19.1961C19.8937 19.614 19.7969 19.8835 19.71 20.1147C19.5981 20.412 19.5219 20.5774 19.4857 20.78C19.4771 20.828 19.4213 20.8524 19.3491 20.8671C19.0367 20.9309 18.8575 20.7379 18.6478 20.6292C18.4769 20.5407 18.0933 20.449 17.7732 20.3616C17.486 20.2832 17.1374 20.2313 16.964 20.1955C16.7063 20.1424 16.8473 19.7404 16.8041 19.6608C16.7248 19.5144 16.4435 19.8549 16.2622 20.0138C16.2195 20.0513 16.1972 20.1003 16.1824 20.1511C16.1677 20.2018 16.1677 20.2591 16.1963 20.3172C16.2598 20.4462 16.3984 20.5059 16.5066 20.5347C16.6015 20.56 17.0312 20.5783 17.6453 20.5711C18.2479 20.5641 18.9703 20.5063 19.2604 20.4555C19.604 20.3955 19.8967 20.3614 20.1927 20.2823C20.4564 20.2117 20.6626 20.1741 20.887 20.1014C21.0775 20.0398 21.2845 20.0292 21.4582 19.9353C21.6209 19.8473 21.7616 19.697 21.8633 19.5524C21.9714 19.3987 22.21 19.4507 22.2896 19.4721C22.4374 19.512 22.1823 19.7967 22.1168 19.9704C22.055 20.1342 22.0088 20.3172 21.9362 20.4909C21.9216 20.5345 21.9073 20.5774 21.8928 20.621C21.8783 20.6646 21.8639 20.7075 21.8058 20.8385" stroke="#E76F51" strokeWidth={2} strokeLinecap="round"/>
                    </Svg>
                  ) : (
                    // Interesse (contorno)
                    <Svg width={40} height={40} viewBox="0 0 36 35" fill="none">
                      <Path d="M21.1996 14.5837C21.1996 13.4294 22.7388 13.1234 23.1472 14.2035C24.135 16.8161 24.8547 19.1533 24.8547 20.4169C24.8547 24.444 21.5818 27.7086 17.5445 27.7086C13.5072 27.7086 10.2343 24.444 10.2343 20.4169C10.2343 19.0593 11.0651 16.4625 12.1665 13.6164C13.5932 9.9294 14.3066 8.08593 15.1872 7.98663C15.469 7.95486 15.7764 8.01198 16.0278 8.14284C16.8135 8.55177 16.8135 10.5624 16.8135 14.5837C16.8135 15.7918 17.7954 16.7712 19.0066 16.7712C20.2178 16.7712 21.1996 15.7918 21.1996 14.5837Z" stroke="#fff" strokeWidth={2}/>
                      <Path d="M16.0825 27.7084L15.701 26.7571C15.0334 25.0924 15.3147 23.1971 16.4369 21.7979V21.7979C17.0053 21.0891 18.0839 21.0891 18.6523 21.7979V21.7979C19.7745 23.1971 20.0557 25.0924 19.3881 26.7571L19.0066 27.7084" stroke="#fff" strokeWidth={2}/>
                    </Svg>
                  )}
                </Animated.View>
                {/* Contador removido */}
                </TouchableOpacity>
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
    // Remover marginLeft fixa aqui para não conflitar com marginLeft inline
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
