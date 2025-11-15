import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated as RNAnimated,
  Easing,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../services/api';

type ServerMessage = {
  id: string;
  content?: string | null;
  attachmentUrl?: string | null;
  createdAt: string;
  readAt?: string | null;
  senderId?: string;
  sender?: {
    id: string;
    name?: string | null;
    profilePicture?: string | null;
  } | null;
};

type MessageResponse = {
  success: boolean;
  messages: ServerMessage[];
};

type SendMessageResponse = {
  success: boolean;
  message: ServerMessage;
};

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
  }, [fadeAnim, slideAnim]);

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
  const chatId = params?.id?.toString() ?? '';
  const title = (params?.name ?? 'Conversa').toString();
  const { user } = useAuth();
  const viewerId = user?.id != null ? String(user.id) : null;
  const [messages, setMessages] = useState<ServerMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [messageError, setMessageError] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const sendBtnAnim = useRef(new RNAnimated.Value(0)).current;
  const inputWidthAnim = useRef(new RNAnimated.Value(1)).current;

  const fetchMessages = useCallback(async () => {
    if (!chatId) return;
    setLoading(true);
    setMessageError(null);
    try {
      const { data } = await api.get<MessageResponse>(`/conversations/${chatId}/messages`, {
        params: { limit: 50 },
      });
      if (data?.success && Array.isArray(data.messages)) {
        setMessages(data.messages);
      } else {
        setMessages([]);
      }
    } catch (error) {
      setMessageError('Não foi possível carregar as mensagens.');
    } finally {
      setLoading(false);
    }
  }, [chatId]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  const preparedMessages = useMemo(() => {
    return [...messages]
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      .map((msg) => {
        const senderId = msg.senderId ?? msg.sender?.id ?? null;
        const isMine = viewerId ? senderId === viewerId : false;
        const text = msg.content?.trim() || (msg.attachmentUrl ? 'Arquivo enviado' : '');
        return { id: msg.id, text, isMine };
      });
  }, [messages, viewerId]);

  const sendMessage = async () => {
    const trimmed = message.trim();
    if (!trimmed || !chatId) return;
    setSending(true);
    try {
      const { data } = await api.post<SendMessageResponse>('/messages', {
        conversationId: chatId,
        content: trimmed,
      });
      if (data?.success && data.message) {
        setMessages((prev) => [...prev, data.message]);
        setMessage('');
      }
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível enviar a mensagem.');
    } finally {
      setSending(false);
    }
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
  }, [message, sendBtnAnim, inputWidthAnim]);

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
        <Text numberOfLines={1} style={styles.title}>
          {title}
        </Text>
        <TouchableOpacity
          style={styles.menuButton}
          onPress={() => setModalVisible(true)}
          accessibilityRole="button"
          accessibilityLabel="Menu"
        >
          <Ionicons name="ellipsis-vertical" size={24} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 320 }} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.stateContainer}>
            <ActivityIndicator color="#FFFFFF" />
            <Text style={styles.stateText}>Carregando mensagens...</Text>
          </View>
        ) : messageError ? (
          <View style={styles.stateContainer}>
            <Text style={styles.stateText}>{messageError}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={fetchMessages}>
              <Text style={styles.retryButtonText}>Tentar novamente</Text>
            </TouchableOpacity>
          </View>
        ) : preparedMessages.length === 0 ? (
          <View style={styles.stateContainer}>
            <Text style={styles.stateText}>Nenhuma mensagem ainda.</Text>
          </View>
        ) : (
          preparedMessages.map((msg) => (
            <AnimatedMessage
              key={msg.id}
              msg={msg}
              style={msg.isMine ? styles.messageBubbleMe : styles.messageBubbleOther}
            />
          ))
        )}
      </ScrollView>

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
            editable={!sending}
          />
        </RNAnimated.View>
        <RNAnimated.View
          style={{
            marginLeft: 8,
            width: sendBtnAnim.interpolate({ inputRange: [0, 1], outputRange: [40, 44] }),
            opacity: sendBtnAnim,
          }}
        >
          <TouchableOpacity
            style={styles.sendCircle}
            onPress={sendMessage}
            disabled={sending}
            accessibilityRole="button"
            accessibilityLabel="Enviar mensagem"
          >
            {sending ? (
              <ActivityIndicator size="small" color="#000000" />
            ) : (
              <Ionicons name="send" size={18} color="#000000" />
            )}
          </TouchableOpacity>
        </RNAnimated.View>
      </View>

      <Modal
        transparent
        visible={modalVisible}
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setModalVisible(false)}
                accessibilityRole="button"
                accessibilityLabel="Fechar menu"
              >
                <Ionicons name="close" size={24} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Opções</Text>
              <View style={styles.modalHeaderPlaceholder} />
            </View>
            <Text style={styles.modalText}>Mais ações do chat estarão disponíveis em breve.</Text>
            <TouchableOpacity style={styles.modalButton} onPress={() => setModalVisible(false)}>
              <Text style={styles.modalButtonText}>Fechar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1E1E',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 16,
  },
  backButton: {
    padding: 6,
    marginRight: 8,
  },
  title: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  menuButton: {
    padding: 6,
    marginLeft: 8,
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
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  modalContent: {
    backgroundColor: '#2A2A2A',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  closeButton: {
    position: 'absolute',
    left: 0,
    padding: 4,
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  modalHeaderPlaceholder: {
    position: 'absolute',
    right: 0,
    width: 32,
    height: 32,
  },
  modalText: {
    color: '#B0B0B0',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 24,
    textAlign: 'center',
  },
  modalButton: {
    backgroundColor: '#E76F51',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  modalButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  stateContainer: {
    flex: 1,
    minHeight: 280,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stateText: {
    color: '#FFFFFF',
    marginTop: 12,
    fontSize: 14,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});