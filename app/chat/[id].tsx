import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Easing,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Animated as RNAnimated,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import SuccessModal from '../../components/SuccessModal';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../services/api';
import {
    formatTagLabel,
    INTEREST_LABELS,
    parseInterestFromTags,
    parseRoleFromTags,
    ROLE_LABELS,
} from '../../utils/tagUtils';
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

type ConversationContext = {
  negotiationId?: string | null;
  postId?: string | null;
  role?: string | null;
  interest?: string | null;
  postCaption?: string | null;
};

type ApiContract = {
  id: string;
  conversationId: string;
  senderId: string;
  postId?: string | null;
  negotiationId?: string | null;
  interest: string;
  role: string;
  workDate: string;
  workAddress: string;
  description?: string | null;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED';
  sender?: {
    id: string;
    name?: string | null;
    profilePicture?: string | null;
  } | null;
  negotiation?: {
    id: string;
    postId?: string | null;
    role?: string | null;
    interest?: string | null;
    postCaption?: string | null;
    post?: { id: string; caption?: string | null } | null;
    chef?: { id?: string | number | null } | null;
    publisher?: { id?: string | number | null } | null;
  } | null;
};

type ConversationsListResponse = {
  success: boolean;
  conversations: Array<{
    id: string;
    context?: ConversationContext | null;
  }>;
};

type Message = { id: string; text: string; isMine: boolean };

type ContractStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED';

type ContractForm = {
  workDate: string;
  workAddress: string;
  description: string;
};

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

const formatWorkDate = (value?: string | null) => {
  if (!value) return 'Sem data definida';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Data inválida';
  return date.toLocaleString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const mergeContext = (base: ConversationContext | null, next: ConversationContext | null) => {
  if (!next) return base;
  if (!base) return next;
  return {
    negotiationId: base.negotiationId ?? next.negotiationId,
    postId: base.postId ?? next.postId,
    role: base.role ?? next.role,
    interest: base.interest ?? next.interest,
    postCaption: base.postCaption ?? next.postCaption,
  };
};

export default function ConversationScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; name?: string; context?: string }>();
  const chatId = params?.id?.toString() ?? '';
  const title = (params?.name ?? 'Conversa').toString();
  const rawContextParam = typeof params?.context === 'string' ? params.context : null;
  const parsedContext = useMemo<ConversationContext | null>(() => {
    if (!rawContextParam) return null;
    try {
      return JSON.parse(decodeURIComponent(rawContextParam));
    } catch {
      return null;
    }
  }, [rawContextParam]);

  const { user } = useAuth();
  const viewerId = user?.id != null ? String(user.id) : null;
  const normalizedUserType = (user?.userType || '').trim().toLowerCase();
  const isChef = normalizedUserType === 'chef';
  const isContractor = normalizedUserType === 'contratante';
  const isEstablishment = normalizedUserType === 'estabelecimento';
  const canIssueContract = isContractor || isEstablishment;

  const [conversationContext, setConversationContext] = useState<ConversationContext | null>(parsedContext);
  const [messages, setMessages] = useState<ServerMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [messageError, setMessageError] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [contractModalVisible, setContractModalVisible] = useState(false);
  const [contractData, setContractData] = useState<ApiContract | null>(null);
  const [contractLoading, setContractLoading] = useState(false);
  const [contractActionLoading, setContractActionLoading] = useState(false);
  const [contractForm, setContractForm] = useState<ContractForm>({ workDate: '', workAddress: '', description: '' });
  const lastAutoOpenContractId = useRef<string | null>(null);
  const sendBtnAnim = useRef(new RNAnimated.Value(0)).current;
  const inputWidthAnim = useRef(new RNAnimated.Value(1)).current;
  const scrollViewRef = useRef<ScrollView>(null);
  const [alertModal, setAlertModal] = useState<{ visible: boolean; title: string; message: string; isError?: boolean }>({
    visible: false,
    title: '',
    message: '',
    isError: false,
  });

  useEffect(() => {
    setConversationContext((prev) => mergeContext(prev, parsedContext));
  }, [parsedContext]);

  useEffect(() => {
    if (contractData) {
      setContractForm({
        workDate: contractData.workDate,
        workAddress: contractData.workAddress,
        description: contractData.description ?? '',
      });
    } else {
      setContractForm({ workDate: '', workAddress: '', description: '' });
    }
  }, [contractData]);

  const fetchMessages = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!chatId) return;
      if (!options?.silent) {
        setLoading(true);
      }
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
        if (!options?.silent) {
          setMessageError('Não foi possível carregar as mensagens.');
        }
      } finally {
        if (!options?.silent) {
          setLoading(false);
        }
      }
    },
    [chatId]
  );

  const fetchLatestContract = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!chatId) return null;
      if (!options?.silent) {
        setContractLoading(true);
      }
      try {
        const { data } = await api.get<{ success: boolean; contracts: ApiContract[] }>(`/contracts/${chatId}`);
        const latest = Array.isArray(data?.contracts) ? data.contracts[0] ?? null : null;
        if (latest) {
          setContractData(latest);
          const negotiation = latest.negotiation;
          const derived: ConversationContext = {
            negotiationId: negotiation?.id ?? latest.negotiationId ?? null,
            postId: negotiation?.postId ?? latest.postId ?? null,
            role: negotiation?.role ?? latest.role ?? null,
            interest: negotiation?.interest ?? latest.interest ?? null,
            postCaption: negotiation?.postCaption ?? negotiation?.post?.caption ?? null,
          };
          setConversationContext((prev) => mergeContext(prev, derived));
        } else {
          setContractData(null);
        }
        return latest;
      } catch (error) {
        if (!options?.silent) {
          setAlertModal({ visible: true, title: 'Contrato', message: 'Não foi possível carregar o contrato desta conversa.', isError: true });
        }
      } finally {
        if (!options?.silent) {
          setContractLoading(false);
        }
      }
      return null;
    },
    [chatId]
  );

  const fetchConversationContext = useCallback(async () => {
    if (!chatId || conversationContext) return;
    try {
      const { data } = await api.get<ConversationsListResponse>('/conversations', { params: { limit: 50 } });
      const match = data?.conversations?.find((c) => c.id === chatId);
      if (match?.context) {
        setConversationContext(match.context);
      }
    } catch {}
  }, [chatId, conversationContext]);

  useEffect(() => {
    fetchMessages();
    fetchLatestContract();
  }, [fetchMessages, fetchLatestContract]);

  useEffect(() => {
    fetchConversationContext();
  }, [fetchConversationContext]);

  useEffect(() => {
    const postId = conversationContext?.postId;
    const missingRole = !conversationContext?.role;
    const missingInterest = !conversationContext?.interest;
    const missingCaption = !conversationContext?.postCaption;
    if (!postId || (!missingRole && !missingInterest && !missingCaption)) {
      return;
    }

    let isMounted = true;
    const controller = new AbortController();

    const loadPostDetails = async () => {
      try {
        const { data } = await api.get(`/posts/${postId}`, {
          signal: controller.signal,
        });
        if (!isMounted) return;
        const rawPost = data?.post ?? data?.data ?? data;
        if (!rawPost) return;
        const derivedRole = parseRoleFromTags(rawPost?.tags);
        const derivedInterest = parseInterestFromTags(rawPost?.tags);
        const caption = rawPost?.caption ?? null;
        if (derivedRole || derivedInterest || caption) {
          setConversationContext((prev) =>
            mergeContext(prev, {
              role: derivedRole ?? undefined,
              interest: derivedInterest ?? undefined,
              postCaption: caption ?? undefined,
            })
          );
        }
      } catch (error) {
        if (__DEV__) {
          console.log('[CHAT] Falha ao carregar detalhes do post', error);
        }
      }
    };

    loadPostDetails();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [
    conversationContext?.interest,
    conversationContext?.postCaption,
    conversationContext?.postId,
    conversationContext?.role,
  ]);

  useFocusEffect(
    useCallback(() => {
      let interval: ReturnType<typeof setInterval> | null = null;
      fetchMessages();
      interval = setInterval(() => {
        fetchMessages({ silent: true });
      }, 1000);

      return () => {
        if (interval) clearInterval(interval);
      };
    }, [fetchMessages])
  );

  useEffect(() => {
    if (!isChef || !contractData) return;
    if (contractData.status !== 'PENDING') return;
    if (contractData.senderId === viewerId) return;
    if (lastAutoOpenContractId.current === contractData.id) return;
    lastAutoOpenContractId.current = contractData.id;
    setContractModalVisible(true);
  }, [contractData, isChef, viewerId]);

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

  useEffect(() => {
    if (preparedMessages.length > 0) {
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [preparedMessages.length]);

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
      setAlertModal({ visible: true, title: 'Erro', message: 'Não foi possível enviar a mensagem.', isError: true });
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

  const handleSendContract = async () => {
    if (!canIssueContract || !chatId) return;
    if (!contractForm.workDate || !contractForm.workAddress) {
      setAlertModal({ visible: true, title: 'Contrato', message: 'Preencha data e endereço do trabalho.', isError: true });
      return;
    }
    setContractActionLoading(true);
    try {
      const { data } = await api.post<{ success: boolean; contract: ApiContract }>('/contracts', {
        conversationId: chatId,
        workDate: contractForm.workDate,
        workAddress: contractForm.workAddress,
        description: contractForm.description,
      });
      if (data?.success && data.contract) {
        setContractData(data.contract);
        const negotiation = data.contract.negotiation;
        setConversationContext((prev) =>
          mergeContext(prev, {
            negotiationId: negotiation?.id ?? data.contract.negotiationId ?? null,
            postId: negotiation?.postId ?? data.contract.postId ?? null,
            role: negotiation?.role ?? data.contract.role ?? null,
            interest: negotiation?.interest ?? data.contract.interest ?? null,
            postCaption: negotiation?.postCaption ?? negotiation?.post?.caption ?? null,
          })
        );
        setAlertModal({ visible: true, title: 'Contrato enviado', message: 'O chef será notificado para analisar a proposta.' });
      }
    } catch (error) {
      setAlertModal({ visible: true, title: 'Contrato', message: 'Não foi possível enviar o contrato.', isError: true });
    } finally {
      setContractActionLoading(false);
    }
  };

  const handleContractAction = async (decision: 'accept' | 'decline') => {
    if (!contractData) return;
    setContractActionLoading(true);
    try {
      const { data } = await api.patch<{ success: boolean; contract: ApiContract }>(
        `/contracts/${contractData.id}`,
        {
          status: decision === 'accept' ? 'ACCEPTED' : 'DECLINED',
        }
      );
      if (data?.success && data.contract) {
        setContractData(data.contract);
        setContractModalVisible(false);
        setAlertModal({ visible: true, title: 'Contrato', message: decision === 'accept' ? 'Contrato aceito com sucesso.' : 'Contrato recusado.' });
      }
    } catch (error) {
      setAlertModal({ visible: true, title: 'Contrato', message: 'Não foi possível registrar sua decisão.', isError: true });
    } finally {
      setContractActionLoading(false);
    }
  };

  const handleOpenContractModal = useCallback(async () => {
    if (!contractData) {
      const latest = await fetchLatestContract({ silent: true });
      if (!latest && isChef) {
        setAlertModal({ visible: true, title: 'Contrato', message: 'Nenhum contrato foi enviado ainda.', isError: true });
        return;
      }
    }
    setContractModalVisible(true);
  }, [contractData, fetchLatestContract, isChef]);

  const contractStatus: ContractStatus | 'NONE' = contractData?.status || 'NONE';
  const hasContract = Boolean(contractData);
  const readableRole = useMemo(() => {
    const label = formatTagLabel(conversationContext?.role, ROLE_LABELS);
    if (label) return label;
    return conversationContext?.role ?? null;
  }, [conversationContext?.role]);
  const readableInterest = useMemo(() => {
    const label = formatTagLabel(conversationContext?.interest, INTEREST_LABELS);
    if (label) return label;
    return conversationContext?.interest ?? null;
  }, [conversationContext?.interest]);
  const contextSummary = useMemo(() => {
    if (!conversationContext) return null;
    const parts: string[] = [];
    if (readableRole) parts.push(readableRole);
    if (conversationContext.postCaption) parts.push(conversationContext.postCaption);
    return parts.join(' - ');
  }, [conversationContext, readableRole]);
  const roleDisplay = readableRole ?? 'N�o informado';
  const interestDisplay = readableInterest ?? 'N�o informado';
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 20 : 0}
    >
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
            onPress={handleOpenContractModal}
            accessibilityRole="button"
            accessibilityLabel="Contrato"
          >
            <Ionicons name="ellipsis-vertical" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <ScrollView 
          ref={scrollViewRef}
          style={styles.messagesArea} 
          contentContainerStyle={{ padding: 16, paddingBottom: 140 }} 
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
        >
          {loading ? (
            <View style={styles.stateContainer}>
              <ActivityIndicator color="#FFFFFF" />
              <Text style={styles.stateText}>Carregando mensagens...</Text>
            </View>
          ) : messageError ? (
            <View style={styles.stateContainer}>
              <Text style={styles.stateText}>{messageError}</Text>
              <TouchableOpacity style={styles.retryButton} onPress={() => fetchMessages()}>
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
              opacity: sendBtnAnim,
              transform: [
                { scale: sendBtnAnim.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) },
              ],
              width: sendBtnAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 32] }),
              marginLeft: sendBtnAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 8] }),
            }}
            pointerEvents={message.trim().length > 0 ? 'auto' : 'none'}
          >
            <TouchableOpacity
              style={styles.sendCircle}
              onPress={sendMessage}
              disabled={sending || message.trim().length === 0}
              accessibilityRole="button"
              accessibilityLabel="Enviar mensagem"
            >
              {sending ? (
                <ActivityIndicator size="small" color="#000000" />
              ) : (
                <Ionicons name="arrow-up" size={18} color="#000000" />
              )}
            </TouchableOpacity>
          </RNAnimated.View>
        </View>

        <Modal
          transparent
          visible={contractModalVisible}
          animationType="fade"
          onRequestClose={() => setContractModalVisible(false)}
        >
          <View style={styles.contractModalOverlay}>
            <ScrollView contentContainerStyle={styles.contractModalContent}>
              <View style={styles.contractCard}>
                <View style={styles.contractHeader}>
                  <TouchableOpacity
                    style={styles.closeButton}
                    onPress={() => setContractModalVisible(false)}
                    accessibilityRole="button"
                    accessibilityLabel="Fechar contrato"
                  >
                    <Ionicons name="close" size={24} color="#FFFFFF" />
                  </TouchableOpacity>
                  <Text style={styles.contractTitle}>{hasContract ? 'Proposta enviada' : 'Contrato da vaga'}</Text>
                  <View style={styles.modalHeaderPlaceholder} />
                </View>

                <Text style={styles.contractSectionLabel}>Contratante</Text>
                <Text style={styles.contractPartner}>{contractData?.sender?.name || title}</Text>

                {contextSummary ? (
                  <View style={{ marginTop: 8 }}>
                    <Text style={styles.contractSectionLabel}>Resumo da vaga</Text>
                    <Text style={styles.contractText}>{contextSummary}</Text>
                  </View>
                ) : null}

                <Text style={styles.contractSectionLabel}>Cargo solicitado</Text>
                <Text style={styles.contractText}>{roleDisplay}</Text>

                <Text style={styles.contractSectionLabel}>Interesse</Text>
                <Text style={styles.contractText}>{interestDisplay}</Text>

                <Text style={styles.contractSectionLabel}>Descri��o da publica��o</Text>
                <Text style={styles.contractText}>{conversationContext?.postCaption ?? 'Sem descri��o'}</Text>

                {contractLoading ? (
                  <View style={styles.contractLoadingArea}>
                    <ActivityIndicator color="#FFFFFF" />
                  </View>
                ) : canIssueContract ? (
                  <>
                    <Text style={styles.contractSectionLabel}>Data e horário</Text>
                    <TextInput
                      style={styles.contractInput}
                      placeholder="2025-11-20T15:00:00-03:00"
                      placeholderTextColor="#8A8A8A"
                      value={contractForm.workDate}
                      onChangeText={(text) => setContractForm((prev) => ({ ...prev, workDate: text }))}
                    />

                    <Text style={styles.contractSectionLabel}>Local do trabalho</Text>
                    <TextInput
                      style={styles.contractInput}
                      placeholder="Endereço"
                      placeholderTextColor="#8A8A8A"
                      value={contractForm.workAddress}
                      onChangeText={(text) => setContractForm((prev) => ({ ...prev, workAddress: text }))}
                    />

                    <Text style={styles.contractSectionLabel}>Observações</Text>
                    <TextInput
                      style={[styles.contractInput, { height: 100 }]}
                      placeholder="Detalhes adicionais"
                      placeholderTextColor="#8A8A8A"
                      value={contractForm.description}
                      onChangeText={(text) => setContractForm((prev) => ({ ...prev, description: text }))}
                      multiline
                    />

                    <View style={styles.contractActions}>
                      <TouchableOpacity
                        style={styles.contractButton}
                        onPress={handleSendContract}
                        disabled={contractActionLoading}
                      >
                        {contractActionLoading ? (
                          <ActivityIndicator color="#000000" />
                        ) : (
                          <Text style={styles.contractButtonText}>
                            {hasContract ? 'Reenviar contrato' : 'Enviar contrato'}
                          </Text>
                        )}
                      </TouchableOpacity>
                    </View>
                  </>
                ) : hasContract ? (
                  contractStatus === 'PENDING' ? (
                    <View style={styles.contractActions}>
                      <TouchableOpacity
                        style={[styles.contractButton, styles.contractButtonSecondary]}
                        onPress={() => handleContractAction('decline')}
                        disabled={contractActionLoading}
                      >
                        <Text style={styles.contractButtonSecondaryText}>Recusar</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.contractButton}
                        onPress={() => handleContractAction('accept')}
                        disabled={contractActionLoading}
                      >
                        {contractActionLoading ? (
                          <ActivityIndicator color="#000000" />
                        ) : (
                          <Text style={styles.contractButtonText}>Aceitar contrato</Text>
                        )}
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <Text style={styles.contractStatusInfo}>
                      Você já respondeu a este contrato. Use os três pontinhos para consultá-lo novamente.
                    </Text>
                  )
                ) : (
                  <Text style={styles.contractStatusInfo}>Nenhum contrato foi enviado ainda.</Text>
                )}

                {!canIssueContract && hasContract ? (
                  <View style={{ marginTop: 24 }}>
                    <Text style={styles.contractSectionLabel}>Data e horário</Text>
                    <Text style={styles.contractText}>{formatWorkDate(contractData?.workDate)}</Text>

                    <Text style={styles.contractSectionLabel}>Local do trabalho</Text>
                    <Text style={styles.contractText}>{contractData?.workAddress}</Text>

                    <Text style={styles.contractSectionLabel}>Observações</Text>
                    <Text style={styles.contractText}>{contractData?.description || 'Sem observações'}</Text>
                  </View>
                ) : null}

                {hasContract && contractStatus !== 'PENDING' ? (
                  <View
                    style={[
                      styles.contractStatusBadge,
                      contractStatus === 'ACCEPTED' ? styles.contractStatusAccepted : styles.contractStatusDeclined,
                    ]}
                  >
                    <Text style={styles.contractStatusText}>
                      {contractStatus === 'ACCEPTED' ? 'Contrato aceito' : 'Contrato recusado'}
                    </Text>
                  </View>
                ) : null}
              </View>
            </ScrollView>
          </View>
        </Modal>

        <SuccessModal
          visible={alertModal.visible}
          onClose={() => setAlertModal({ visible: false, title: '', message: '', isError: false })}
          title={alertModal.title}
          message={alertModal.message}
          isError={alertModal.isError}
          buttonText="OK"
        />
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1E1E',
  },
  messagesArea: {
    flex: 1,
    backgroundColor: '#2A2A2A',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 16,
    backgroundColor: '#1E1E1E',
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
  contractModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  contractModalContent: {
    maxHeight: '85%',
    width: '100%',
  },
  contractCard: {
    backgroundColor: '#1F1F1F',
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: '#2E2E2E',
  },
  contractHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  closeButton: {
    position: 'absolute',
    left: 0,
    padding: 4,
  },
  modalHeaderPlaceholder: {
    width: 32,
    height: 32,
  },
  contractTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  contractSectionLabel: {
    color: '#B0B0B0',
    marginTop: 16,
    fontSize: 13,
    textTransform: 'uppercase',
  },
  contractPartner: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    marginTop: 4,
  },
  contractText: {
    color: '#FFFFFF',
    marginTop: 4,
    lineHeight: 20,
  },
  contractStatusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    marginTop: 20,
  },
  contractStatusAccepted: {
    backgroundColor: 'rgba(78, 201, 135, 0.2)',
  },
  contractStatusDeclined: {
    backgroundColor: 'rgba(231, 111, 81, 0.2)',
  },
  contractStatusText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  contractStatusInfo: {
    color: '#FFFFFF',
    marginTop: 16,
    textAlign: 'center',
  },
  contractActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  contractButton: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
  },
  contractButtonText: {
    color: '#111111',
    fontWeight: '700',
  },
  contractButtonSecondary: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  contractButtonSecondaryText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  contractLoadingArea: {
    marginTop: 24,
    alignItems: 'center',
  },
  contractInput: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#2E2E2E',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#FFFFFF',
    marginTop: 8,
  },
});
