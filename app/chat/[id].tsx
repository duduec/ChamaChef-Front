import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  DeviceEventEmitter,
  Easing,
  Keyboard,
  Modal,
  Platform,
  Animated as RNAnimated,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import SuccessModal from '../../components/SuccessModal';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../services/api';
import { parseInterestFromTags, parseRoleFromTags } from '../../utils/tagUtils';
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
    establishmentName?: string | null;
    userType?: string | null;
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

type ContractStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED';
type ContractStatusLabel = 'AGUARDANDO_RESPOSTA' | 'EM_ANDAMENTO' | 'NEGOCIACAO_RECUSADA';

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
  statusLabel?: ContractStatusLabel | string | null;
  sender?: {
    id: string;
    name?: string | null;
    establishmentName?: string | null;
    userType?: string | null;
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

type ContractForm = {
  workDate: string;
  workTime: string;
  workAddress: string;
  description: string;
};

type ContractMutationResponse = {
  success: boolean;
  contract?: ApiContract | null;
  message?: string | null;
};

const resolveDisplayName = (user?: { name?: string | null; establishmentName?: string | null; userType?: string | null }) => {
  const normalizedType = String(user?.userType || '').trim().toUpperCase();
  const est = (user?.establishmentName || '').trim();
  if (est && (!normalizedType || normalizedType === 'ESTABELECIMENTO' || normalizedType === 'ESTABLISHMENT')) {
    return est;
  }
  const fallback = (user?.name || '').trim();
  return fallback || est || 'Conversa';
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

const getWorkDateInputs = (value?: string | null) => {
  if (!value) return { date: '', time: '' };
  const [rawDate, rawTime] = value.split('T');
  if (!rawTime) {
    return {
      date: rawDate ?? '',
      time: '',
    };
  }
  const timeMatch = rawTime.match(/^(\d{2}:\d{2})/);
  return {
    date: rawDate ?? '',
    time: timeMatch ? timeMatch[1] : '',
  };
};

const formatWorkDateOnly = (value?: string | null) => {
  if (!value) return 'Sem data definida';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Data invÃ¡lida';
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

const formatWorkTimeOnly = (value?: string | null) => {
  if (!value) return 'Sem horÃ¡rio definido';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'HorÃ¡rio invÃ¡lido';
  return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
};

const CONTRACT_LABEL_TO_STATUS: Record<ContractStatusLabel, ContractStatus> = {
  AGUARDANDO_RESPOSTA: 'PENDING',
  EM_ANDAMENTO: 'ACCEPTED',
  NEGOCIACAO_RECUSADA: 'DECLINED',
};

const normalizeContractStatusFromLabel = (value?: string | null): ContractStatus | null => {
  if (!value) return null;
  const normalized = value.toString().trim().toUpperCase();
  if (!normalized) return null;
  if (normalized in CONTRACT_LABEL_TO_STATUS) {
    return CONTRACT_LABEL_TO_STATUS[normalized as ContractStatusLabel];
  }
  if (normalized.includes('AGUARD') || normalized.includes('RESP') || normalized.includes('PEND')) {
    return 'PENDING';
  }
  if (
    normalized.includes('ANDAMENTO') ||
    normalized.includes('ACEIT') ||
    normalized.includes('ACCEPT') ||
    normalized.includes('PROGRESS')
  ) {
    return 'ACCEPTED';
  }
  if (normalized.includes('RECUS') || normalized.includes('DECLIN')) {
    return 'DECLINED';
  }
  return null;
};

const deriveContractStatusFromContract = (contract?: ApiContract | null): ContractStatus | 'NONE' => {
  const byLabel = normalizeContractStatusFromLabel(contract?.statusLabel);
  if (byLabel) return byLabel;
  const fallback = normalizeContractStatusFromLabel(contract?.status ?? null);
  if (fallback) return fallback;
  return contract?.status ?? 'NONE';
};

const getNegotiationIdFromContract = (contract?: ApiContract | null): string | null => {
  if (!contract) return null;
  const ids = [contract.negotiationId, contract.negotiation?.id];
  for (const raw of ids) {
    if (raw === undefined || raw === null) continue;
    const normalized = String(raw).trim();
    if (normalized.length > 0) {
      return normalized;
    }
  }
  return null;
};

const normalizeContractPayload = (
  contract?: ApiContract | null,
  fallbackLabel?: ContractStatusLabel
): ApiContract | null => {
  if (!contract) return null;
  const rawLabel = typeof contract.statusLabel === 'string' ? contract.statusLabel.trim() : '';
  const rawStatus = typeof contract.status === 'string' ? contract.status.trim() : '';
  const resolvedLabel = rawLabel || fallbackLabel || rawStatus || null;
  const normalizedStatus =
    normalizeContractStatusFromLabel(resolvedLabel) ??
    normalizeContractStatusFromLabel(rawStatus) ??
    (rawStatus ? (rawStatus as ContractStatus) : null);
  return {
    ...contract,
    ...(resolvedLabel ? { statusLabel: resolvedLabel } : {}),
    ...(normalizedStatus ? { status: normalizedStatus } : {}),
  };
};

const buildWorkDatePayload = (dateValue: string, timeValue: string) => {
  if (!dateValue || !timeValue) return '';
  const normalizedTime = timeValue.length === 5 ? `${timeValue}:00` : timeValue;
  const parsed = new Date(`${dateValue}T${normalizedTime}`);
  if (Number.isNaN(parsed.getTime())) return '';
  const offsetMinutes = -parsed.getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMinutes);
  const hours = String(Math.floor(abs / 60)).padStart(2, '0');
  const minutes = String(abs % 60).padStart(2, '0');
  return `${dateValue}T${normalizedTime}${sign}${hours}:${minutes}`;
};

// Máscara para campo de data em formato DD/MM/AAAA enquanto digita
const maskDateInput = (text: string) => {
  const digits = text.replace(/\D/g, '').slice(0, 8); // Max 8 dígitos (DDMMYYYY)
  const len = digits.length;
  if (len <= 2) return digits; // D ou DD
  if (len <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`; // DD/MM ou DD/M
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`; // DD/MM/YYYY
};

// Máscara para horário HH:MM enquanto digita
const maskTimeInput = (text: string) => {
  const digits = text.replace(/\D/g, '').slice(0, 4); // Max 4 dígitos (HHMM)
  if (digits.length <= 2) return digits; // H ou HH
  return `${digits.slice(0, 2)}:${digits.slice(2)}`; // HH:MM
};

// Converte entrada mascarada DD/MM/AAAA para AAAA-MM-DD para payload
const normalizeDateInput = (input: string) => {
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(input)) {
    const [day, month, year] = input.split('/');
    return `${year}-${month}-${day}`;
  }
  return input; // Caso já esteja AAAA-MM-DD ou inválido, retorna como veio
};

// Exibe data ISO (AAAA-MM-DD) como mascarada DD/MM/AAAA
const formatDateToMasked = (iso: string) => {
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [year, month, day] = iso.split('-');
    return `${day}/${month}/${year}`;
  }
  return iso;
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
  const insets = useSafeAreaInsets();
  const KEYBOARD_EXTRA_OFFSET = 46; // ajuste fino: sobe mais um pouco
  const router = useRouter();
  const params = useLocalSearchParams<{
    id?: string;
    name?: string;
    establishmentName?: string;
    userType?: string;
    context?: string;
    fromVagas?: string;
    origin?: string;
  }>();
  const routeProfile = useMemo(
    () => ({
      name: typeof params?.name === 'string' ? params.name : null,
      establishmentName: typeof params?.establishmentName === 'string' ? params.establishmentName : null,
      userType: typeof params?.userType === 'string' ? params.userType : null,
    }),
    [params?.establishmentName, params?.name, params?.userType]
  );
  const chatId = params?.id?.toString() ?? '';
  const title = resolveDisplayName(routeProfile);
  const rawContextParam = typeof params?.context === 'string' ? params.context : null;
  const fromVagas = params?.fromVagas === '1' || params?.origin === 'vagas';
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
  const [contractSent, setContractSent] = useState(false);
  const [contractForm, setContractForm] = useState<ContractForm>({
    workDate: '',
    workTime: '',
    workAddress: '',
    description: '',
  });
  const [originalContractForm, setOriginalContractForm] = useState<ContractForm>({
    workDate: '',
    workTime: '',
    workAddress: '',
    description: '',
  });
  const lastAutoOpenContractId = useRef<string | null>(null);
  const sendBtnAnim = useRef(new RNAnimated.Value(0)).current;
  const inputWidthAnim = useRef(new RNAnimated.Value(1)).current;
  const scrollViewRef = useRef<ScrollView>(null);
  const charCounterAnim = useRef(new RNAnimated.Value(0)).current;
  
  // Keyboard handling para resposta imediata
  const kbHeightAnim = useRef(new RNAnimated.Value(40)).current;
  const [kbHeight, setKbHeight] = useState(40);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const [alertModal, setAlertModal] = useState<{ visible: boolean; title: string; message: string; isError?: boolean }>({
    visible: false,
    title: '',
    message: '',
    isError: false,
  });
  const [showNoContractModal, setShowNoContractModal] = useState(false);
  const contractStatus = useMemo<ContractStatus | 'NONE'>(() => deriveContractStatusFromContract(contractData), [contractData]);
  const hasContract = Boolean(contractData);
  const showContractForm = useMemo(() => {
    return canIssueContract && contractStatus !== 'ACCEPTED' && contractStatus !== 'DECLINED';
  }, [canIssueContract, contractStatus]);
  const showChefAcceptFooter = useMemo(() => {
    return !canIssueContract && hasContract && (contractStatus === 'PENDING' || contractStatus === 'ACCEPTED');
  }, [canIssueContract, hasContract, contractStatus]);

  const contractPartnerProfile = useMemo(() => {
    const senderProfile = contractData?.sender
      ? {
          id: contractData.sender.id,
          name: contractData.sender.name ?? null,
          establishmentName: contractData.sender.establishmentName ?? null,
          userType: contractData.sender.userType ?? null,
        }
      : null;
    const viewerIsSender =
      senderProfile?.id !== undefined && senderProfile?.id !== null && viewerId
        ? String(senderProfile.id) === viewerId
        : false;

    const resolvedEstablishmentName =
      senderProfile?.establishmentName ||
      (viewerIsSender ? user?.establishmentName ?? null : routeProfile?.establishmentName ?? null) ||
      user?.establishmentName ||
      null;

    const resolvedUserType =
      senderProfile?.userType ||
      (viewerIsSender ? user?.userType ?? null : routeProfile?.userType ?? null) ||
      user?.userType ||
      null;

    const resolvedName =
      senderProfile?.name ||
      (viewerIsSender ? user?.name ?? null : routeProfile?.name ?? null) ||
      user?.name ||
      title;

    return {
      name: resolvedName,
      establishmentName: resolvedEstablishmentName,
      userType: resolvedUserType,
    };
  }, [contractData?.sender, routeProfile, title, user?.establishmentName, user?.name, user?.userType, viewerId]);

  const closeContractModal = useCallback(() => {
    setContractModalVisible(false);
  }, []);

  // Keyboard listeners para atualização imediata sem animação
  useEffect(() => {
    const showListener = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => {
        const rawHeight = e.endCoordinates?.height ?? 0;
        const offset = Math.max(rawHeight - (insets?.bottom ?? 0), 0);
        const adjusted = Math.max(offset + KEYBOARD_EXTRA_OFFSET, 0);
        kbHeightAnim.setValue(adjusted);
        setKbHeight(adjusted);
        setIsKeyboardOpen(true);
      }
    );
    const hideListener = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        kbHeightAnim.setValue(40);
        setKbHeight(40);
        setIsKeyboardOpen(false);
      }
    );
    return () => {
      showListener.remove();
      hideListener.remove();
    };
  }, [kbHeightAnim, insets?.bottom]);

  useEffect(() => {
    setConversationContext((prev) => mergeContext(prev, parsedContext));
  }, [parsedContext]);

  useEffect(() => {
    if (showNoContractModal) {
      const timer = setTimeout(() => {
        setShowNoContractModal(false);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [showNoContractModal]);

  useEffect(() => {
    if (contractData) {
      const { date, time } = getWorkDateInputs(contractData.workDate);
      const formData = {
        workDate: date ? formatDateToMasked(date) : '',
        workTime: time,
        workAddress: contractData.workAddress ?? '',
        description: contractData.description ?? '',
      };
      setContractForm(formData);
      setOriginalContractForm(formData);
      // Se há contractData, significa que já foi enviado
      setContractSent(true);
    } else {
      setContractForm({
        workDate: '',
        workTime: '',
        workAddress: '',
        description: '',
      });
      setOriginalContractForm({
        workDate: '',
        workTime: '',
        workAddress: '',
        description: '',
      });
      setContractSent(false);
    }
  }, [contractData]);

  // Animação do contador de caracteres
  useEffect(() => {
    RNAnimated.timing(charCounterAnim, {
      toValue: contractForm.description.length > 0 ? 1 : 0,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [contractForm.description.length, charCounterAnim]);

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
          setMessageError('NÃ£o foi possÃ­vel carregar as mensagens.');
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
        const latestRaw = Array.isArray(data?.contracts) ? data.contracts[0] ?? null : null;
        const latest = normalizeContractPayload(latestRaw);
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
          setAlertModal({ visible: true, title: 'Contrato', message: 'NÃ£o foi possÃ­vel carregar o contrato desta conversa.', isError: true });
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
    if (fromVagas) {
      fetchLatestContract();
    }
  }, [fetchMessages, fetchLatestContract, fromVagas]);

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
      // Notifica a lista para atualizar e faz tentativa de marcar como lidas
      try {
        if (chatId) {
          DeviceEventEmitter.emit('conversation:opened', chatId);
          // Tenta marcar como lidas (ignora falhas silenciosamente)
          api
            .post(`/conversations/${chatId}/read`)
            .catch(() => {});
        }
      } catch {}
      interval = setInterval(() => {
        fetchMessages({ silent: true });
      }, 1000);

      return () => {
        if (interval) clearInterval(interval);
      };
    }, [fetchMessages])
  );

  // Verifica se o formulário foi modificado
  const isFormModified = useMemo(() => {
    return (
      contractForm.workDate !== originalContractForm.workDate ||
      contractForm.workTime !== originalContractForm.workTime ||
      contractForm.workAddress !== originalContractForm.workAddress ||
      contractForm.description !== originalContractForm.description
    );
  }, [contractForm, originalContractForm]);

  // Valida formulário
  const isContractFormValid = useMemo(() => {
    return (
      contractForm.workDate.trim().length > 0 &&
      contractForm.workTime.trim().length > 0 &&
      contractForm.workAddress.trim().length > 0
    );
  }, [contractForm]);

  // Removido auto-open do contrato para evitar bug na animação de scroll das mensagens
  // useEffect(() => {
  //   if (!fromVagas) return;
  //   if (!isChef || !contractData) return;
  //   if (contractStatus !== 'PENDING') return;
  //   if (contractData.senderId === viewerId) return;
  //   if (lastAutoOpenContractId.current === contractData.id) return;
  //   lastAutoOpenContractId.current = contractData.id;
  //   setContractModalVisible(true);
  // }, [contractData, contractStatus, isChef, viewerId, fromVagas]);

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
      setAlertModal({ visible: true, title: 'Erro', message: 'NÃ£o foi possÃ­vel enviar a mensagem.', isError: true });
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
    const trimmedDate = contractForm.workDate.trim();
    const trimmedTime = contractForm.workTime.trim();
    const trimmedAddress = contractForm.workAddress.trim();
    const trimmedDescription = contractForm.description.trim();
    if (!trimmedDate || !trimmedTime || !trimmedAddress) {
      setAlertModal({
        visible: true,
        title: 'Contrato',
        message: 'Preencha data, hora e local do trabalho.',
        isError: true,
      });
      return;
    }
    const normalizedDate = normalizeDateInput(trimmedDate);
    const workDatePayload = buildWorkDatePayload(normalizedDate, trimmedTime);
    if (!workDatePayload) {
      setAlertModal({
        visible: true,
        title: 'Contrato',
        message: 'Data ou horÃ¡rio invÃ¡lidos.',
        isError: true,
      });
      return;
    }
    const normalizeString = (value?: string | null) => {
      if (typeof value !== 'string') return null;
      const trimmed = value.trim();
      return trimmed.length > 0 ? trimmed : null;
    };
    const normalizeId = (value?: string | number | null) => {
      if (value === undefined || value === null) return null;
      const trimmed = String(value).trim();
      return trimmed.length > 0 ? trimmed : null;
    };
    const resolvedNegotiationId =
      normalizeId(conversationContext?.negotiationId) ??
      normalizeId(contractData?.negotiationId) ??
      normalizeId(contractData?.negotiation?.id);
    const resolvedPostId =
      normalizeId(conversationContext?.postId) ??
      normalizeId(contractData?.postId) ??
      normalizeId(contractData?.negotiation?.postId);
    const resolvedRole =
      normalizeString(conversationContext?.role) ??
      normalizeString(contractData?.role) ??
      normalizeString(contractData?.negotiation?.role);
    const resolvedInterest =
      normalizeString(conversationContext?.interest) ??
      normalizeString(contractData?.interest) ??
      normalizeString(contractData?.negotiation?.interest);
    const contractPayload: Record<string, any> = {
      conversationId: chatId,
      workDate: workDatePayload,
      workAddress: trimmedAddress,
      description: trimmedDescription,
    };
    if (resolvedNegotiationId) {
      contractPayload.negotiationId = resolvedNegotiationId;
    }
    if (resolvedPostId) {
      contractPayload.postId = resolvedPostId;
    }
    if (resolvedRole) {
      contractPayload.role = resolvedRole;
    }
    if (resolvedInterest) {
      contractPayload.interest = resolvedInterest;
    }
    setContractActionLoading(true);
    try {
      const { data } = await api.post<ContractMutationResponse>('/contracts', contractPayload);
      if (data?.success && data.contract) {
        const normalizedContract = normalizeContractPayload(data.contract, 'AGUARDANDO_RESPOSTA');
        setContractData(normalizedContract);
        const source = normalizedContract ?? data.contract;
        const negotiation = source?.negotiation;
        setConversationContext((prev) =>
          mergeContext(prev, {
            negotiationId: negotiation?.id ?? source?.negotiationId ?? null,
            postId: negotiation?.postId ?? source?.postId ?? null,
            role: negotiation?.role ?? source?.role ?? null,
            interest: negotiation?.interest ?? source?.interest ?? null,
            postCaption: negotiation?.postCaption ?? negotiation?.post?.caption ?? null,
          })
        );
        setContractSent(true);
        // Atualiza o form original para o novo valor enviado
        setOriginalContractForm({
          workDate: trimmedDate,
          workTime: trimmedTime,
          workAddress: trimmedAddress,
          description: trimmedDescription,
        });
      } else {
        
        setAlertModal({
          visible: true,
          title: 'Contrato',
          message: data?.message ?? 'Nao foi possivel registrar o contrato.',
          isError: true,
        });
      }
    } catch (error) {
      
      setAlertModal({ visible: true, title: 'Contrato', message: 'NÃ£o foi possÃ­vel enviar o contrato.', isError: true });
    } finally {
      setContractActionLoading(false);
    }
  };

  // Apenas aceitar contrato (removida opção de recusar)
  const handleAcceptContract = async () => {
    if (!contractData) return;
    setContractActionLoading(true);
    try {
      const { data } = await api.patch<ContractMutationResponse>(`/contracts/${contractData.id}`, { status: 'ACCEPTED' });
      if (data?.success && data.contract) {
        const normalizedContract = normalizeContractPayload(data.contract, 'EM_ANDAMENTO');
        setContractData(normalizedContract);
        // Aguarda feedback visual antes de fechar
        setTimeout(() => {
          closeContractModal();
        }, 1500);
        const negotiationId = getNegotiationIdFromContract(normalizedContract) ?? getNegotiationIdFromContract(contractData);
        DeviceEventEmitter.emit('negotiations:contractAccepted', {
          negotiationId: negotiationId ?? undefined,
          statusLabel: normalizedContract?.statusLabel ?? normalizedContract?.status ?? 'EM_ANDAMENTO',
          status: normalizedContract?.status ?? undefined,
          contractId: normalizedContract?.id ?? data.contract.id,
        });
        DeviceEventEmitter.emit('negotiations:reload');
      }
    } catch (error) {
      setAlertModal({ visible: true, title: 'Contrato', message: 'Nao foi possivel aceitar o contrato.', isError: true });
    } finally {
      setContractActionLoading(false);
    }
  };
  const handleOpenContractModal = useCallback(async () => {
    if (!fromVagas) return; // bloquear acesso quando não vier de Vagas
    // Sempre busca o mais recente antes de abrir (garante exibição do reenvio)
    const latest = await fetchLatestContract({ silent: true });
    if (!latest && isChef) {
      setShowNoContractModal(true);
      return;
    }
    setContractModalVisible(true);
  }, [fetchLatestContract, isChef, fromVagas]);

  const isContractFormValidDetailed = useMemo(() => {
    const rawDate = contractForm.workDate.trim();
    const rawTime = contractForm.workTime.trim();
    const rawAddress = contractForm.workAddress.trim();
    const rawDescription = contractForm.description.trim();
    if (!rawDate || !rawTime || !rawAddress || !rawDescription) return false; // todos os campos precisam estar preenchidos

    // Validação de data DD/MM/AAAA futura
    const dateMatch = rawDate.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (!dateMatch) return false;
    const [_, dd, mm, yyyy] = dateMatch;
    const iso = `${yyyy}-${mm}-${dd}`;
    const dObj = new Date(iso + 'T00:00:00');
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const dateValidStructure = !Number.isNaN(dObj.getTime()) && dObj.getFullYear() === Number(yyyy) && (dObj.getMonth() + 1) === Number(mm) && dObj.getDate() === Number(dd);
    const dateIsFuture = dObj.getTime() > todayStart.getTime();
    if (!dateValidStructure || !dateIsFuture) return false;

    // Validação de hora HH:MM 24h (impede 88:88)
    const timeValid = /^([01]\d|2[0-3]):[0-5]\d$/.test(rawTime);
    if (!timeValid) return false;

    return true;
  }, [contractForm.workDate, contractForm.workTime, contractForm.workAddress, contractForm.description]);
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
          {fromVagas ? (
            <TouchableOpacity
              style={[styles.menuButton, (isChef && !hasContract) && { opacity: 0.3 }]}
              onPress={(isChef && !hasContract) ? undefined : handleOpenContractModal}
              disabled={isChef && !hasContract}
              accessibilityRole="button"
              accessibilityLabel="Contrato"
            >
              <MaterialCommunityIcons name="file-document-edit-outline" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          ) : (
            <View style={styles.menuButtonPlaceholder} />
          )}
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
            <View style={[styles.stateContainer, fromVagas && styles.stateContainerFromVagas]}>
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
          <RNAnimated.View style={[styles.inputWrapper, { flex: 1 }]}>
            <TextInput
              style={[styles.input, { paddingRight: 72 }]}
              placeholder="Mensagem"
              placeholderTextColor="#8A8A8A"
              value={message}
              onChangeText={setMessage}
              returnKeyType="send"
              onSubmitEditing={sendMessage}
              editable={!sending}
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
          </RNAnimated.View>
        </RNAnimated.View>

        {fromVagas ? (
          <Modal
            transparent
            visible={contractModalVisible}
            animationType="fade"
            onRequestClose={closeContractModal}
            onDismiss={closeContractModal}
          >
            <View style={styles.contractModalOverlay}>
              <View style={styles.contractModalContent}>
                  {/* Header fixo */}
                  <View style={styles.contractCard}>
                    <View style={styles.contractHeader}>
                      <TouchableOpacity
                        style={styles.closeButton}
                        onPress={closeContractModal}
                        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                        accessibilityRole="button"
                        accessibilityLabel="Fechar contrato"
                      >
                        <Ionicons name="close" size={24} color="#FFFFFF" />
                      </TouchableOpacity>
                      <Text style={styles.contractTitle} numberOfLines={1} ellipsizeMode="clip">Contrato da vaga</Text>
                      <View style={styles.modalHeaderPlaceholder} />
                    </View>
                  </View>

                  {/* ScrollView com nome e inputs */}
                  <ScrollView
                    style={{ flex: 1 }}
                    contentContainerStyle={{
                      paddingHorizontal: 20,
                      paddingBottom: showContractForm
                        ? (isKeyboardOpen ? 200 : 16)
                        : showChefAcceptFooter
                          ? 160
                          : 24,
                    }}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                    scrollEnabled={showContractForm ? isKeyboardOpen : true}
                  >
                    <Text style={styles.contractSectionLabel}>Nome</Text>
                    <Text style={styles.contractPartner}>
                      {resolveDisplayName(contractPartnerProfile)}
                    </Text>

                      {contractLoading ? (
                        <View style={styles.contractLoadingArea}>
                          <ActivityIndicator color="#FFFFFF" />
                        </View>
                      ) : canIssueContract ? (
                        <>
                          {contractStatus === 'ACCEPTED' ? (
                            <View style={{ marginTop: canIssueContract ? 16 : 8 }}>
                              <View style={styles.contractSeparator} />
                              <Text style={styles.contractSectionLabel}>Data</Text>
                              <Text style={styles.contractText}>{formatWorkDateOnly(contractData?.workDate)}</Text>
                              <View style={styles.contractSeparator} />
                              <Text style={styles.contractSectionLabel}>Horário</Text>
                              <Text style={styles.contractText}>{formatWorkTimeOnly(contractData?.workDate)}</Text>
                              <View style={styles.contractSeparator} />
                              <Text style={styles.contractSectionLabel}>Endereço</Text>
                              <Text style={styles.contractText}>{contractData?.workAddress || 'Sem endereço informado'}</Text>
                              <View style={styles.contractSeparator} />
                              <Text style={styles.contractSectionLabel}>Descrição</Text>
                              <Text style={styles.contractText}>{contractData?.description || 'Sem descrição'}</Text>
                            </View>
                          ) : contractStatus === 'DECLINED' ? (
                            <View style={{ marginTop: canIssueContract ? 16 : 8 }}>
                              <View style={styles.contractSeparator} />
                              <Text style={styles.contractSectionLabel}>Data</Text>
                              <Text style={styles.contractText}>{formatWorkDateOnly(contractData?.workDate)}</Text>
                              <View style={styles.contractSeparator} />
                              <Text style={styles.contractSectionLabel}>Horário</Text>
                              <Text style={styles.contractText}>{formatWorkTimeOnly(contractData?.workDate)}</Text>
                              <View style={styles.contractSeparator} />
                              <Text style={styles.contractSectionLabel}>Endereço</Text>
                              <Text style={styles.contractText}>{contractData?.workAddress || 'Sem endereço informado'}</Text>
                              <View style={styles.contractSeparator} />
                              <Text style={styles.contractSectionLabel}>Descrição</Text>
                              <Text style={styles.contractText}>{contractData?.description || 'Sem descrição'}</Text>
                            </View>
                          ) : (
                            <>
                              <Text style={styles.contractSectionLabel}>Data</Text>
                              <TextInput
                                style={styles.contractInput}
                                placeholder="DD/MM/AAAA"
                                placeholderTextColor="#8A8A8A"
                                value={contractForm.workDate}
                                keyboardType="number-pad"
                                onChangeText={(text) => {
                                  const masked = maskDateInput(text);
                                  setContractForm((prev) => ({ ...prev, workDate: masked }));
                                }}
                              />
                              <Text style={styles.contractSectionLabel}>Horário</Text>
                              <TextInput
                                style={styles.contractInput}
                                placeholder="HH:MM"
                                placeholderTextColor="#8A8A8A"
                                value={contractForm.workTime}
                                keyboardType="number-pad"
                                onChangeText={(text) => {
                                  const masked = maskTimeInput(text);
                                  setContractForm((prev) => ({ ...prev, workTime: masked }));
                                }}
                              />
                              <Text style={styles.contractSectionLabel}>Endereço</Text>
                              <TextInput
                                style={styles.contractInput}
                                placeholder="Endereço"
                                placeholderTextColor="#8A8A8A"
                                value={contractForm.workAddress}
                                onChangeText={(text) => setContractForm((prev) => ({ ...prev, workAddress: text }))}
                              />
                              <Text style={styles.contractSectionLabel}>Descrição</Text>
                              <View style={styles.contractInputWrapper}>
                                <TextInput
                                  style={[styles.contractInput, styles.contractInputMultiline]}
                                  placeholder="Detalhes adicionais"
                                  placeholderTextColor="#8A8A8A"
                                  value={contractForm.description}
                                  onChangeText={(text) => {
                                    const limited = text.slice(0, 150);
                                    setContractForm((prev) => ({ ...prev, description: limited }));
                                  }}
                                  maxLength={150}
                                  multiline
                                  scrollEnabled={false}
                                />
                                <RNAnimated.Text style={[
                                  styles.contractCharCounterInInput,
                                  contractForm.description.length >= 150 && { color: '#E76F51' },
                                  {
                                    opacity: charCounterAnim,
                                  },
                                ]}>{contractForm.description.length}/150</RNAnimated.Text>
                              </View>
                            </>
                          )}
                        </>
                      ) : hasContract ? (
                        <>
                          <View style={{ marginTop: 8 }}>
                            <View style={styles.contractSeparator} />
                            <Text style={styles.contractSectionLabel}>Data</Text>
                            <Text style={styles.contractText}>{formatWorkDateOnly(contractData?.workDate)}</Text>

                            <View style={styles.contractSeparator} />
                            <Text style={styles.contractSectionLabel}>Horário</Text>
                            <Text style={styles.contractText}>{formatWorkTimeOnly(contractData?.workDate)}</Text>

                            <View style={styles.contractSeparator} />
                            <Text style={styles.contractSectionLabel}>Endereço</Text>
                            <Text style={styles.contractText}>{contractData?.workAddress || 'Sem endereço informado'}</Text>

                            <View style={styles.contractSeparator} />
                            <Text style={styles.contractSectionLabel}>Descrição</Text>
                            <Text style={styles.contractText}>{contractData?.description || 'Sem descrição'}</Text>
                          </View>
                        </>
                      ) : (
                        <Text style={styles.contractStatusInfo}>Nenhum contrato foi enviado ainda.</Text>
                      )}

                      {hasContract && contractStatus !== 'PENDING' ? (
                        <View
                          style={[
                            styles.contractStatusBadge,
                            contractStatus === 'ACCEPTED' ? styles.contractStatusAccepted : styles.contractStatusDeclined,
                            contractStatus === 'ACCEPTED' && { alignSelf: 'center', marginTop: 220 },
                            contractStatus === 'DECLINED' && { alignSelf: 'center', marginTop: 220 },
                          ]}
                        >
                          <Text style={styles.contractStatusText}>
                            {contractStatus === 'ACCEPTED' ? 'Contrato aceito' : 'Contrato recusado'}
                          </Text>
                        </View>
                      ) : null}
                  </ScrollView>

                  {/* Botão fixo no rodapé */}
                  {canIssueContract && contractStatus !== 'ACCEPTED' && contractStatus !== 'DECLINED' ? (
                    <View style={styles.contractFooter}>
                      <TouchableOpacity
                        style={[
                          styles.contractButton,
                          styles.contractButtonNarrow,
                          (contractStatus === 'PENDING' || (!isContractFormValid && !contractSent) || contractActionLoading || (contractSent && !isFormModified)) && styles.contractButtonDisabled,
                        ]}
                        onPress={contractStatus === 'PENDING' ? undefined : handleSendContract}
                        disabled={contractStatus === 'PENDING' || contractActionLoading || (!isContractFormValid && !contractSent) || (contractSent && !isFormModified)}
                        accessibilityRole="button"
                        accessibilityLabel={contractStatus === 'PENDING' ? 'Contrato enviado' : (contractSent && !isFormModified ? 'Contrato enviado' : (hasContract || isFormModified ? 'Reenviar contrato' : 'Enviar contrato'))}
                      >
                        {contractActionLoading ? (
                          <ActivityIndicator color="#000000" />
                        ) : (contractStatus === 'PENDING' || (contractSent && !isFormModified)) ? (
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                            <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
                            <Text style={styles.contractButtonText}>Contrato enviado</Text>
                          </View>
                        ) : (
                          <Text style={styles.contractButtonText}>
                            {hasContract || isFormModified ? 'Reenviar contrato' : 'Enviar contrato'}
                          </Text>
                        )}
                      </TouchableOpacity>
                    </View>
                  ) : null}
                  {/* Botão fixo para chef aceitar contrato */}
                  {showChefAcceptFooter ? (
                    <View style={styles.contractFooter}>
                      <TouchableOpacity
                        style={[
                          styles.contractButton,
                          styles.contractButtonNarrow,
                          (contractActionLoading || contractStatus === 'ACCEPTED') && styles.contractButtonDisabled,
                        ]}
                        onPress={contractStatus === 'PENDING' ? handleAcceptContract : undefined}
                        disabled={contractActionLoading || contractStatus === 'ACCEPTED'}
                        accessibilityRole="button"
                        accessibilityLabel={contractStatus === 'ACCEPTED' ? 'Contrato aceito' : 'Aceitar o contrato'}
                      >
                        {contractActionLoading ? (
                          <ActivityIndicator color="#000000" />
                        ) : contractStatus === 'ACCEPTED' ? (
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                            <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
                            <Text style={styles.contractButtonText}>Contrato aceito</Text>
                          </View>
                        ) : (
                          <Text style={styles.contractButtonText}>Aceitar o contrato</Text>
                        )}
                      </TouchableOpacity>
                    </View>
                  ) : null}
                </View>
            </View>
          </Modal>
        ) : null}

        <SuccessModal
          visible={alertModal.visible}
          onClose={() => setAlertModal({ visible: false, title: '', message: '', isError: false })}
          title={alertModal.title}
          message={alertModal.message}
          isError={alertModal.isError}
          buttonText="OK"
        />

        {/* Modal customizado: Nenhum contrato */}
        <Modal
          visible={showNoContractModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowNoContractModal(false)}
        >
          <View style={styles.noContractModalOverlay}>
            <View style={styles.noContractModalCard}>
              <View style={styles.noContractHeader}>
                <Text style={styles.noContractTitle}>Nenhum contrato foi enviado ainda</Text>
              </View>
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
  messagesArea: {
    flex: 1,
    backgroundColor: '#1E1E1E',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 16,
    backgroundColor: '#1E1E1E',
    borderBottomWidth: 1,
    borderBottomColor: '#2E2E2E',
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
  menuButtonPlaceholder: {
    width: 36,
    height: 36,
    marginLeft: 8,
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
  inputWrapper: {
    position: 'relative',
  },
  sendCircle: {
    width: 56,
    height: 36,
    borderRadius: 18,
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
  stateContainerFromVagas: {
    justifyContent: 'flex-start',
    paddingTop: 40,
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
    backgroundColor: '#1E1E1E',
  },
  contractModalContent: {
    flexGrow: 1,
    width: '100%',
    paddingTop: 56,
    paddingBottom: 160,
    paddingHorizontal: 20,
  },
  contractCard: {
    width: '100%',
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  contractHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    marginBottom: 24,
    paddingTop: 4,
    paddingHorizontal: 20,
    position: 'relative',
    minHeight: 40,
  },
  closeButton: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    // Avança mais o ícone para fora do padding esquerdo
    marginLeft: -24,
  },
  modalHeaderPlaceholder: {
    width: 40,
    height: 40,
  },
  contractTitle: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: 40,
    lineHeight: 40,
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  contractSectionLabel: {
    color: '#B0B0B0',
    marginTop: 16,
    fontSize: 13,
  },
  contractPartner: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '400',
    lineHeight: 22,
    marginTop: 8,
  },
  contractText: {
    color: '#FFFFFF',
    marginTop: 4,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '400',
  },
  contractStatusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 999,
    marginTop: 96,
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
    fontSize: 18,
  },
  contractStatusInfo: {
    color: '#FFFFFF',
    marginTop: 16,
    textAlign: 'center',
  },
  contractActions: {
    flexDirection: 'column',
    gap: 12,
    marginTop: 24,
  },
  contractFooter: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 72,
    alignItems: 'center',
  },
  contractButtonNarrow: {
    flex: undefined,
    width: '60%',
    alignSelf: 'center',
  },
  contractButton: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
  },
  contractButtonDisabled: {
    opacity: 0.4,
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
  contractActionButtonNarrow: {
    flex: undefined,
    width: '70%',
    alignSelf: 'center',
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
    backgroundColor: '#262626',
  },
  contractCharCounter: {
    color: '#B0B0B0',
    fontSize: 12,
    textAlign: 'right',
    marginTop: 6,
  },
  contractInputWrapper: {
    position: 'relative',
    width: '100%',
  },
  contractInputMultiline: {
    height: 120,
    paddingBottom: 28,
  },
  contractCharCounterInInput: {
    position: 'absolute',
    right: 12,
    bottom: 8,
    fontSize: 12,
    color: '#B0B0B0',
  },
  noContractModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  noContractModalCard: {
    width: '86%',
    maxWidth: 520,
    backgroundColor: '#1E1E1E',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  noContractHeader: {
    width: '100%',
    alignItems: 'center',
  },
  noContractTitle: {
    color: '#F5F5F5',
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  contractSeparator: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginVertical: 12,
  },
});




