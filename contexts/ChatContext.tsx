import React, { createContext, ReactNode, useContext, useState } from 'react';

type Message = {
  id: string;
  text: string;
  isMine: boolean;
};

type Chat = {
  id: string;
  name: string;
  time: string;
  lastMessage: string;
  unread: number;
  avatar: any;
  isMine: boolean;
};

type ChatContextType = {
  chats: Chat[];
  updateLastMessage: (chatId: string, message: string, isMine: boolean) => void;
  getMessages: (chatId: string) => Message[];
  addMessage: (chatId: string, message: Message) => void;
};

const ChatContext = createContext<ChatContextType | undefined>(undefined);

const initialChats: Chat[] = [
  {
    id: '1',
    name: 'João Silva',
    time: '10:30',
    lastMessage: 'Olá! Vi sua publicação sobre a vaga...',
    unread: 12,
    avatar: require('../assets/images/3DCCHEF.png'),
    isMine: true,
  },
  {
    id: '2',
    name: 'Restaurante Bella Vista',
    time: 'Ontem',
    lastMessage: 'Obrigado pelo interesse! Podemos conversar?',
    unread: 0,
    avatar: require('../assets/images/3DESTABELECIMENTO.png'),
    isMine: false,
  },
  {
    id: '3',
    name: 'Maria Santos',
    time: '12/11',
    lastMessage: 'Perfeito! Vamos marcar para amanhã então.',
    unread: 0,
    avatar: require('../assets/images/3DMAO.png'),
    isMine: false,
  },
];

const initialMessages: Record<string, Message[]> = {
  '1': [
    { id: '1', text: 'Olá! Tudo bem?', isMine: false },
    { id: '2', text: 'Oi! Tudo sim, e você?', isMine: true },
    { id: '3', text: 'Podemos conversar sobre a vaga?', isMine: false },
    { id: '4', text: 'Claro! Manda as infos :)', isMine: true },
  ],
  '2': [
    { id: '1', text: 'Obrigado pelo interesse!', isMine: false },
  ],
  '3': [
    { id: '1', text: 'Perfeito! Vamos marcar para amanhã então.', isMine: false },
  ],
};

export function ChatProvider({ children }: { children: ReactNode }) {
  const [chats, setChats] = useState<Chat[]>(initialChats);
  const [messagesMap, setMessagesMap] = useState<Record<string, Message[]>>(initialMessages);

  const updateLastMessage = (chatId: string, message: string, isMine: boolean) => {
    setChats((prev) =>
      prev.map((chat) =>
        chat.id === chatId
          ? { ...chat, lastMessage: message, isMine, time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) }
          : chat
      )
    );
  };

  const getMessages = (chatId: string): Message[] => {
    return messagesMap[chatId] || [];
  };

  const addMessage = (chatId: string, message: Message) => {
    setMessagesMap((prev) => ({
      ...prev,
      [chatId]: [...(prev[chatId] || []), message],
    }));
    updateLastMessage(chatId, message.text, message.isMine);
  };

  return (
    <ChatContext.Provider value={{ chats, updateLastMessage, getMessages, addMessage }}>
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
}
