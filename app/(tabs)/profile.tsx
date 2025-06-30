import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

export default function ProfileScreen() {
  const spinAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let isMounted = true;
    const spinOnce = () => {
      spinAnim.setValue(0);
      Animated.timing(spinAnim, {
        toValue: 1,
        duration: 1800,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished && isMounted) {
          spinOnce();
        }
      });
    };
    spinOnce();
    return () => { isMounted = false; };
  }, [spinAnim]);

  const spin = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={styles.container}>
      <Animated.View style={{ transform: [{ rotate: spin }], marginBottom: 24 }}>
        <Ionicons name="person-circle" size={64} color="#E76F51" />
      </Animated.View>
      <Text style={styles.title}>Tela de Perfil</Text>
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