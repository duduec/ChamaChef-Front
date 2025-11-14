import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Easing, Animated as RNAnimated, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useChat } from '../../contexts/ChatContext';

type Message = { id: string; text: string; isMine: boolean };

function AnimatedMessage({ msg, style }: { msg: Message; style: any }) {
  const fadeAnim = useRef(new RNAnimated.Value(0)).current;
  const slideAnim = useRef(new RNAnimated.Value(20)).current;

  useEffect(() => {
    RNAnimated.parallel([
      RNAnimated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      RNAnimated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <RNAnimated.View
      style={[
        style,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      <Text style={styles.messageText}>{msg.text}</Text>
    </RNAnimated.View>
  );
}

export default function ConversationScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; name?: string }>();
  const chatId = params?.id?.toString() ?? '1';
  const title = (params?.name ?? 'Conversa').toString();
  const { getMessages, addMessage } = useChat();
  const messages = getMessages(chatId);
  const [message, setMessage] = useState('');
  const sendBtnAnim = useRef(new RNAnimated.Value(0)).current;
  const inputWidthAnim = useRef(new RNAnimated.Value(1)).current;

  const sendMessage = () => {
    const trimmed = message.trim();
    if (!trimmed) return;
    const newMsg = { id: String(Date.now()), text: trimmed, isMine: true };
    addMessage(chatId, newMsg);
    setMessage('');
  };

  useEffect(() => {
    const visible = message.trim().length > 0;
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
  }, [message]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Voltar"
        >
          <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text numberOfLines={1} style={styles.title}>{title}</Text>
        {/* Placeholder para balancear o centro do título */}
        <View style={styles.rightPlaceholder} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 320 }} showsVerticalScrollIndicator={false}>
        {messages.map((msg) => (
          <AnimatedMessage
            key={msg.id}
            msg={msg}
            style={msg.isMine ? styles.messageBubbleMe : styles.messageBubbleOther}
          />
        ))}
      </ScrollView>

      {/* Barra de input fixa no rodapé */}
      <View style={styles.inputBar}>
        <RNAnimated.View style={{ flex: inputWidthAnim }}>
          <TextInput
            style={styles.input}
            placeholder="Mensagem"
            placeholderTextColor="#8A8A8A"
            value={message}
            onChangeText={setMessage}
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
            width: sendBtnAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 40] }),
            marginLeft: sendBtnAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 8] }),
          }}
          pointerEvents={message.trim().length > 0 ? 'auto' : 'none'}
        >
          <TouchableOpacity onPress={sendMessage} disabled={message.trim().length === 0}>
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
    backgroundColor: '#2A2A2A',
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
  inputBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 10,
    backgroundColor: '#1E1E1E',
    borderTopWidth: 1,
    borderTopColor: '#2E2E2E',
  },
  input: {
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
