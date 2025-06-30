import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

export default function SearchScreen() {
  const zoomAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(zoomAnim, {
          toValue: 1.2,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(zoomAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [zoomAnim]);

  return (
    <View style={styles.container}>
      <Animated.View style={{ transform: [{ scale: zoomAnim }], marginBottom: 24 }}>
        <Ionicons name="search" size={64} color="#E76F51" />
      </Animated.View>
      <Text style={styles.title}>Tela de busca</Text>
      <Text style={styles.desc}>Essa tela ainda está no forno, volte mais tarde...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1E1E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: '#fff',
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  desc: {
    color: '#b0b0b0',
    fontSize: 18,
    textAlign: 'center',
    maxWidth: 300,
    lineHeight: 26,
  },
});