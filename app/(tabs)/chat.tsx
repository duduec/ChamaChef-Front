import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

export default function ChatScreen() {
  // Animação para as três bolinhas
  const progress1 = useRef(new Animated.Value(0)).current;
  const progress2 = useRef(new Animated.Value(0)).current;
  const progress3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const createAnimation = (animatedValue: Animated.Value, delay: number) => {
      return Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(animatedValue, {
            toValue: 1,
            duration: 220,
            useNativeDriver: true,
          }),
          Animated.timing(animatedValue, {
            toValue: 0,
            duration: 220, 
            useNativeDriver: true,
          }),
        ])
      );
    };

    const anim1 = createAnimation(progress1, 0);
    const anim2 = createAnimation(progress2, 10);
    const anim3 = createAnimation(progress3, 120);

    anim1.start();
    anim2.start();
    anim3.start();

    return () => {
      anim1.stop();
      anim2.stop();
      anim3.stop();
    };
  }, [progress1, progress2, progress3]);

  return (
    <View style={styles.container}>
      <View style={{ alignItems: 'center', marginBottom: 24, position: 'relative', width: 64, height: 64 }}>
        <Ionicons name="chatbubble-outline" size={64} color="#E76F51" />
        <View style={styles.dotsOverlay}>
          <Animated.View
            style={[
              styles.dot,
              {
                transform: [
                  {
                    translateY: progress1.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, 0.8], 
                    }),
                  },
                ],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.dot,
              {
                transform: [
                  {
                    translateY: progress2.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, 0.8],
                    }),
                  },
                ],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.dot,
              {
                transform: [
                  {
                    translateY: progress3.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, 0.8],
                    }),
                  },
                ],
              },
            ]}
          />
        </View>
      </View>
      <Text style={styles.title}>Tela de Conversa</Text>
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
  dotsOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 23,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    width: 64,
    height: 18,
    zIndex: 2,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#E76F51',
    marginHorizontal: 3,
  },
});