import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View, Animated as RNAnimated, Easing } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function ConversationScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; name?: string }>();
  const title = (params?.name ?? 'Conversa').toString();
  const [message, setMessage] = useState('');
  const sendBtnAnim = useRef(new RNAnimated.Value(0)).current;

  useEffect(() => {
    const visible = message.trim().length > 0;
    RNAnimated.timing(sendBtnAnim, {
      toValue: visible ? 1 : 0,
      duration: 160,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();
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
        {/* Conteúdo de mensagens (mock) */}
        <View style={styles.messageBubbleOther}>
          <Text style={styles.messageText}>Olá! Tudo bem?</Text>
        </View>
        <View style={styles.messageBubbleMe}>
          <Text style={styles.messageText}>Oi! Tudo sim, e você?</Text>
        </View>
        <View style={styles.messageBubbleOther}>
          <Text style={styles.messageText}>Podemos conversar sobre a vaga?</Text>
        </View>
        <View style={styles.messageBubbleMe}>
          <Text style={styles.messageText}>Claro! Manda as infos :)</Text>
        </View>
      </ScrollView>

      {/* Barra de input fixa no rodapé */}
      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          placeholder="Mensagem"
          placeholderTextColor="#8A8A8A"
          value={message}
          onChangeText={setMessage}
          returnKeyType="send"
          onSubmitEditing={() => setMessage('')}
        />
        <RNAnimated.View
          style={[
            styles.sendOverlay,
            {
              opacity: sendBtnAnim,
              transform: [
                { scale: sendBtnAnim.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) },
              ],
            },
          ]}
          pointerEvents={message.trim().length > 0 ? 'auto' : 'none'}
        >
          <TouchableOpacity
            onPress={() => setMessage('')}
            activeOpacity={message.trim().length > 0 ? 0.85 : 1}
            disabled={message.trim().length === 0}
          >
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
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#1E1E1E',
    borderTopWidth: 1,
    borderTopColor: '#2E2E2E',
  },
  input: {
    flex: 1,
    backgroundColor: '#000000',
    color: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 10,
    height: 44,
    paddingRight: 55,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2E2E2E',
    fontSize: 14,
  },
  sendOverlay: {
    position: 'absolute',
    right: 20,
    top: 16,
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
