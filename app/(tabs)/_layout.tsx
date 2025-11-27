import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
// Tipos detalhados removidos para evitar conflitos de resolução de módulos; usaremos tipagem flexível
import { Tabs } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Animated, DeviceEventEmitter, Dimensions, Easing, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../../contexts/AuthContext';

const TAB_ICONS = [
  { name: 'home', icon: 'home-outline', iconLib: 'Ionicons' },
  { name: 'search', icon: 'search-outline', iconLib: 'Ionicons' },
  { name: 'new', icon: 'plus-square', iconLib: 'Feather' }, 
  { name: 'chat', icon: 'chatbubble-outline', iconLib: 'Ionicons' },
  { name: 'profile', icon: 'person-outline', iconLib: 'Ionicons' },
];

const TAB_BAR_HEIGHT = 90;
const INDICATOR_SIZE = 44;
const INDICATOR_COLOR = '#232323';
const INDICATOR_RADIUS = 12;

function CustomTabBar({ state, descriptors, navigation }: any) {
  const { isGuest } = useAuth();
  const width = Dimensions.get('window').width;
  const tabWidth = width / TAB_ICONS.length;
  // Animated values para posição e escala do quadrado cinza
  const translateX = useRef(new Animated.Value(state.index * tabWidth)).current;
  const scale = useRef(new Animated.Value(1)).current;
  const [overlayActive, setOverlayActive] = useState(false);
  const [homeIconScale, setHomeIconScale] = useState(1);

  // Listener simples sem animação
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('overlayActiveChanged', (value: boolean) => {
      setOverlayActive(!!value);
    });
    return () => sub.remove();
  }, []);

  // Listener para animação do ícone home
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('homeIconPulse', () => {
      setHomeIconScale(0.85);
      setTimeout(() => setHomeIconScale(1), 230);
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    // Sequência de animação: encolhe levemente, move, expande
    Animated.sequence([
      Animated.timing(scale, {
        toValue: 0.93,
        duration: 50,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.parallel([
        Animated.timing(translateX, {
          toValue: state.index * tabWidth,
          duration: 160,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 1,
          duration: 120,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, [state.index, tabWidth, translateX, scale]);

  return (
    <View style={[styles.tabBar, { height: TAB_BAR_HEIGHT, display: overlayActive ? 'none' : 'flex' }]}>
      {/* Indicador animado quadrado centrado atrás do ícone ativo */}
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: (TAB_BAR_HEIGHT - INDICATOR_SIZE) / 2,
          left: 0,
          width: INDICATOR_SIZE,
          height: INDICATOR_SIZE,
          borderRadius: INDICATOR_RADIUS,
          backgroundColor: INDICATOR_COLOR,
          transform: [
            {
              translateX: Animated.add(
                translateX,
                new Animated.Value((tabWidth - INDICATOR_SIZE) / 2)
              ),
            },
            { scale },
          ],
          zIndex: 0,
        }}
      />
      {state.routes.map((route: any, idx: number) => {
        const { options } = descriptors[route.key];
        const focused = state.index === idx;
        const iconName = TAB_ICONS[idx].icon as any;
        const iconLib = TAB_ICONS[idx].iconLib;
  const restricted = route.name === 'profile' || route.name === 'new' || route.name === 'chat';
        const isDisabled = isGuest && restricted;
        const color = isDisabled ? '#888' : focused ? '#E76F51' : '#fff';
        return (
          <TouchableOpacity
            key={route.key}
            accessibilityRole="button"
            accessibilityState={focused ? { selected: true } : isDisabled ? { disabled: true } : {}}
            onPress={() => {
              if (isDisabled) {
                Alert.alert('Acesso restrito', 'Entre para acessar esta área.');
                return;
              }
              // Se já está focado e é a home, emite evento para scroll ao topo
              if (focused && route.name === 'home') {
                // Apenas rolar para o topo sem disparar refresh
                DeviceEventEmitter.emit('homeScrollToTop');
                DeviceEventEmitter.emit('homeIconPulse');
              } else if (!focused) {
                navigation.navigate(route.name);
              }
            }}
            style={[styles.tab, { width: tabWidth, height: TAB_BAR_HEIGHT }]}
            activeOpacity={isDisabled ? 1 : 0.7}
          >
            <Animated.View style={{ 
              alignItems: 'center', 
              justifyContent: 'center', 
              height: INDICATOR_SIZE,
              transform: route.name === 'home' ? [{ scale: homeIconScale }] : undefined
            }}>
              {iconLib === 'Ionicons' ? (
                <Ionicons name={iconName} size={28} color={color} />
              ) : iconLib === 'MaterialCommunityIcons' ? (
                <MaterialCommunityIcons name={iconName} size={28} color={color} />
              ) : (
                <Feather name={iconName} size={28} color={color} />
              )}
            </Animated.View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props: any) => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="home" />
      <Tabs.Screen name="search" />
      <Tabs.Screen name="new" />
      <Tabs.Screen name="chat" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#1a1a1a',
    borderTopWidth: 0,
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    // Elevação / sombra leve
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowOffset: { width: 0, height: -4 },
    shadowRadius: 12,
    elevation: 12,
  },
  tab: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
