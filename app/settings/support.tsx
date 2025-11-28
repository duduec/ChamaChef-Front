import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Easing, Keyboard, Platform, Animated as RNAnimated, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

export default function SupportScreen({ onBackPress }: { onBackPress?: () => void }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scrollViewRef = useRef<ScrollView>(null);

  const goBack = () => {
    if (onBackPress) return onBackPress();
    router.replace('/settings');
  };

  const [messages, setMessages] = useState([
    { id: '1', from: 'system', text: 'Olá! Como podemos ajudar você hoje?' },
  ]);
  const [input, setInput] = useState('');
  const isSendVisible = input.trim().length > 0;
  const sendBtnAnim = useRef(new RNAnimated.Value(0)).current;

  useEffect(() => {
    const to = isSendVisible ? 1 : 0;
    RNAnimated.timing(sendBtnAnim, {
      toValue: to,
      duration: 160,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();
  }, [isSendVisible, sendBtnAnim]);
  const kbHeightAnim = useRef(new RNAnimated.Value(40)).current; // base confortável igual ao chat
  const BASE_BOTTOM = 40; // mesma base confortável quando teclado fechado (chat)
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);

  useEffect(() => {
    const showListener = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => {
        const raw = e?.endCoordinates?.height ?? 0;
        const offset = Math.max(raw - (insets?.bottom ?? 0), 0);
        kbHeightAnim.setValue(offset + 46); // aumenta a margem acima do teclado
        setIsKeyboardOpen(true);
      }
    );
    const hideListener = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => { kbHeightAnim.setValue(BASE_BOTTOM); setIsKeyboardOpen(false); }
    );
    return () => {
      showListener.remove();
      hideListener.remove();
    };
  }, [insets?.bottom, kbHeightAnim]);

  const sendMessage = () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    const userMsg = { id: String(Date.now()), from: 'user', text: trimmed };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    // garante scroll para última mensagem
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 50);
    // Simulação de resposta automática básica
    setTimeout(() => {
      setMessages(prev => [...prev, { id: String(Date.now() + 1), from: 'system', text: 'Recebido! Vamos analisar e em breve retornamos.' }]);
      // scroll após resposta
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 50);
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
        ref={scrollViewRef}
        style={styles.messagesArea}
        contentContainerStyle={{ padding: 16, paddingBottom: isKeyboardOpen ? 200 : 56 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        scrollIndicatorInsets={{ bottom: isKeyboardOpen ? 200 : 56 }}
        contentInset={{ bottom: isKeyboardOpen ? 200 : 56 }}
        onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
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

      {/* Overlay de fundo para cobrir área abaixo do input quando teclado abre */}
      <RNAnimated.View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: kbHeightAnim,
          backgroundColor: '#1E1E1E',
        }}
        pointerEvents="none"
      />

      <RNAnimated.View style={[styles.inputBar, { bottom: kbHeightAnim, paddingBottom: 0 }]}> 
        <View style={[styles.inputWrapper, { flex: 1 }]}> 
          <TextInput
            style={[styles.inputField, { paddingRight: 72 }]}
            placeholder="Mensagem"
            placeholderTextColor="#8A8A8A"
            value={input}
            onChangeText={setInput}
            returnKeyType="send"
            onSubmitEditing={sendMessage}
          />
          <RNAnimated.View
            style={{
              position: 'absolute',
              right: 8,
              top: '50%',
              transform: [
                { translateY: -18 },
                { scale: sendBtnAnim.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) },
              ],
              opacity: sendBtnAnim,
              width: 56,
              height: 36,
            }}
            pointerEvents={isSendVisible ? 'auto' : 'none'}
          >
            <TouchableOpacity onPress={sendMessage} disabled={!isSendVisible}>
              <View style={styles.sendCircle}>
                <Ionicons name="arrow-up" size={18} color="#000" />
              </View>
            </TouchableOpacity>
          </RNAnimated.View>
        </View>
      </RNAnimated.View>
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
    borderRadius: 22,
    marginBottom: 10,
    maxWidth: '80%',
  },
  messageBubbleMe: {
    alignSelf: 'flex-end',
    backgroundColor: '#E76F51',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 22,
    marginBottom: 10,
    maxWidth: '80%',
  },
  messageText: {
    color: '#FFFFFF',
    fontSize: 14,
  },
  messagesArea: {
    flex: 1,
    backgroundColor: '#1E1E1E',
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
    backgroundColor: '#2A2A2A',
    color: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 10,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#2E2E2E',
    fontSize: 14,
  },
  sendCircle: {
    width: 56,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputWrapper: {
    position: 'relative',
  },
});
