import { Ionicons } from '@expo/vector-icons';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import type { NavigationHelpers, ParamListBase } from '@react-navigation/native';
import { Tabs } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, StyleSheet, TouchableOpacity, View } from 'react-native';

const TAB_ICONS = [
  { name: 'home', icon: 'home-outline' },
  { name: 'search', icon: 'search-outline' },
  { name: 'new', icon: 'add-circle-outline' },
  { name: 'chat', icon: 'chatbubble-outline' },
  { name: 'profile', icon: 'person-outline' },
];

const TAB_BAR_HEIGHT = 90;
const INDICATOR_SIZE = 44;
const INDICATOR_COLOR = '#232323';
const INDICATOR_RADIUS = 12;

// Tipagem explícita para CustomTabBar
interface CustomTabBarProps extends BottomTabBarProps {
  state: any; // fallback para evitar erro de importação
  descriptors: any;
  navigation: NavigationHelpers<ParamListBase>;
}

function CustomTabBar({ state, descriptors, navigation }: CustomTabBarProps) {
  const width = Dimensions.get('window').width;
  const tabWidth = width / TAB_ICONS.length;
  const translateX = useRef(new Animated.Value(state.index * tabWidth)).current;

  useEffect(() => {
    Animated.spring(translateX, {
      toValue: state.index * tabWidth,
      useNativeDriver: true,
      speed: 20,
      bounciness: 8,
    }).start();
  }, [state.index, tabWidth]);

  return (
    <View style={[styles.tabBar, { height: TAB_BAR_HEIGHT }]}>  
      {/* Indicador animado ocupa toda a faixa da tab */}
      <Animated.View
        style={[
          {
            position: 'absolute',
            top: 0,
            left: 0,
            width: tabWidth,
            height: TAB_BAR_HEIGHT,
            backgroundColor: INDICATOR_COLOR,
            borderRadius: 16, // leve arredondamento opcional
            zIndex: 0,
            transform: [{ translateX }],
          },
        ]}
      />
      {state.routes.map((route: any, idx: number) => {
        const { options } = descriptors[route.key];
        const focused = state.index === idx;
        const iconName = TAB_ICONS[idx].icon as React.ComponentProps<typeof Ionicons>["name"];
        const color = focused ? '#E76F51' : '#fff';
        return (
          <TouchableOpacity
            key={route.key}
            accessibilityRole="button"
            accessibilityState={focused ? { selected: true } : {}}
            onPress={() => {
              if (!focused) navigation.navigate(route.name);
            }}
            style={[styles.tab, { width: tabWidth, height: TAB_BAR_HEIGHT }]}
            activeOpacity={0.7}
          >
            <View style={{ alignItems: 'center', justifyContent: 'center', height: INDICATOR_SIZE }}>
              <Ionicons name={iconName} size={28} color={color} />
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={props => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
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
    position: 'relative',
  },
  tab: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
