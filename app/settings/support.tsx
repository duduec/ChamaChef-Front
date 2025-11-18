import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Easing, Animated as RNAnimated, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function SupportScreen({ onBackPress }: { onBackPress?: () => void }) {
  const router = useRouter();

  const goBack = () => {
    if (onBackPress) return onBackPress();
    router.replace('/settings');
  };

  const [messages, setMessages] = useState([
    { id: '1', from: 'system', text: 'Olá! Como podemos ajudar você hoje?' },
  ]);
  const [input, setInput] = useState('');
  const sendBtnAnim = useRef(new RNAnimated.Value(0)).current;
  const inputWidthAnim = useRef(new RNAnimated.Value(1)).current;

  useEffect(() => {
    const visible = input.trim().length > 0;
    RNAnimated.parallel([
      RNAnimated.timing(sendBtnAnim, {
        toValue: visible ? 1 : 0,
        duration: 160,
        easing: Easing.out(Easing.ease),
        useNativeDriver: false,
      }),
      RNAnimated.timing(inputWidthAnim, {
        toValue: visible ? 0.99 : 1,
        duration: 160,
        easing: Easing.out(Easing.ease),
        useNativeDriver: false,
      }),
    ]).start();
  }, [input]);

  const sendMessage = () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    const userMsg = { id: String(Date.now()), from: 'user', text: trimmed };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    // Simulação de resposta automática básica
    setTimeout(() => {
      setMessages(prev => [...prev, { id: String(Date.now() + 1), from: 'system', text: 'Recebido! Vamos analisar e em breve retornamos.' }]);
    }, 1200);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={goBack}
          accessibilityRole="button"
          accessibilityLabel="Voltar"
        >
          <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text numberOfLines={1} style={styles.title}>Suporte</Text>
        <View style={styles.rightPlaceholder} />
      </View>

      <ScrollView
        style={styles.messagesArea}
        contentContainerStyle={{ padding: 16, paddingBottom: 90 }}
        showsVerticalScrollIndicator={false}
      >
        {messages.map((msg) => {
          if (msg.from === 'system') {
            return (
              <View key={msg.id} style={styles.messageBubbleOther}>
                <Text style={styles.messageText}>{msg.text}</Text>
              </View>
            );
          }
          return (
            <View key={msg.id} style={styles.messageBubbleMe}>
              <Text style={styles.messageText}>{msg.text}</Text>
            </View>
          );
        })}
      </ScrollView>

      <View style={styles.inputBar}>
        <RNAnimated.View style={{ flex: inputWidthAnim }}>
          <TextInput
            style={styles.inputField}
            placeholder="Mensagem"
            placeholderTextColor="#8A8A8A"
            value={input}
            onChangeText={setInput}
            returnKeyType="send"
            onSubmitEditing={sendMessage}
          />
        </RNAnimated.View>

        <RNAnimated.View
          style={{
            opacity: sendBtnAnim,
            transform: [
              { scale: sendBtnAnim.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) },
            ],
            width: sendBtnAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 32] }),
            marginLeft: sendBtnAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 8] }),
          }}
          pointerEvents={input.trim().length > 0 ? 'auto' : 'none'}
        >
          <TouchableOpacity onPress={sendMessage} disabled={input.trim().length === 0}>
            <View style={styles.sendCircle}>
              <Ionicons name="arrow-up" size={18} color="#000" />
            </View>
          </TouchableOpacity>
        </RNAnimated.View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1E1E',
  },
  header: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#2E2E2E',
  },
  backButton: {
    position: 'absolute',
    left: 8,
    padding: 6,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    maxWidth: '70%',
    textAlign: 'center',
  },
  rightPlaceholder: {
    position: 'absolute',
    right: 8,
    width: 24,
    height: 24,
  },
  messageBubbleOther: {
    alignSelf: 'flex-start',
    backgroundColor: '#1E1E1E',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    marginBottom: 10,
    maxWidth: '80%',
  },
  messageBubbleMe: {
    alignSelf: 'flex-end',
    backgroundColor: '#E76F51',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    marginBottom: 10,
    maxWidth: '80%',
  },
  messageText: {
    color: '#FFFFFF',
    fontSize: 14,
  },
  messagesArea: {
    flex: 1,
    backgroundColor: '#2A2A2A',
  },
  inputBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 10,
    paddingBottom: 66,
    backgroundColor: '#1E1E1E',
    borderTopWidth: 1,
    borderTopColor: '#2E2E2E',
  },
  inputField: {
    width: '100%',
    backgroundColor: '#000000',
    color: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 10,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2E2E2E',
    fontSize: 14,
  },
  sendCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
