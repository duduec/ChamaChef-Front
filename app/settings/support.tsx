import Ionicons from '@expo/vector-icons/Ionicons';
import Octicons from '@expo/vector-icons/Octicons';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Easing, FlatList, Image, KeyboardAvoidingView, Platform, Animated as RNAnimated, SafeAreaView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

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

  useEffect(() => {
    const visible = input.trim().length > 0;
    RNAnimated.timing(sendBtnAnim, {
      toValue: visible ? 1 : 0,
      duration: 160,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();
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
      <View style={styles.topMask} pointerEvents="none" />
      <TouchableOpacity style={styles.backBtn} onPress={goBack} accessibilityLabel="Voltar">
        <Octicons name="chevron-left" size={28} color="#FFFFFF" />
      </TouchableOpacity>
      <View style={styles.titleOverlay} pointerEvents="none">
        <Text style={styles.screenTitle}>Suporte</Text>
      </View>

      {/* Avatar topo removido conforme pedido */}

      {/* Área de conversa com fundo cinza claro cobrindo até a parte inferior (input dentro) */}
      <View style={styles.chatArea}>
        <FlatList
          data={messages}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.chatContent}
          renderItem={({ item }) => {
            if (item.from === 'system') {
              return (
                <View style={styles.messageRowSystem}>
                  <View style={styles.avatarSmall}>
                    <Image source={require('../../assets/images/3DCCHEF.png')} style={styles.avatarSmallImage} resizeMode="cover" />
                  </View>
                  <View style={[styles.bubble, styles.bubbleSystem]}>
                    <Text style={styles.bubbleText}>{item.text}</Text>
                  </View>
                </View>
              );
            }
            return (
              <View style={styles.messageRowUser}>
                <View style={[styles.bubble, styles.bubbleUser]}>
                  <Text style={styles.bubbleText}>{item.text}</Text>
                </View>
              </View>
            );
          }}
        />

        {/* Input inferior dentro da área para manter o fundo atrás */}
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={24}>
          <View style={styles.inputBar}>
            <TextInput
              style={styles.textInput}
              placeholder="Digite sua mensagem..."
              placeholderTextColor="#888"
              value={input}
              onChangeText={setInput}
              returnKeyType="send"
              onSubmitEditing={sendMessage}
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
              pointerEvents={input.trim().length > 0 ? 'auto' : 'none'}
            >
              <TouchableOpacity
                onPress={sendMessage}
                activeOpacity={input.trim().length > 0 ? 0.85 : 1}
                disabled={input.trim().length === 0}
              >
                <View style={styles.sendCircle}>
                  <Ionicons name="arrow-up" size={18} color="#fff" />
                </View>
              </TouchableOpacity>
            </RNAnimated.View>
          </View>
        </KeyboardAvoidingView>
      </View>
      {/* Máscara inferior para garantir que a área sob o input fique coberta pelo mesmo fundo do chat */}
      <View style={styles.bottomMask} pointerEvents="none" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1E1E',
    paddingTop: 96,
  },
  topMask: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 160,
    backgroundColor: '#1E1E1E',
    zIndex: 1,
  },
  backBtn: {
    position: 'absolute',
    top: 80,
    left: 20,
    padding: 8,
    zIndex: 2,
  },
  titleOverlay: {
    position: 'absolute',
    top: 128,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 2,
  },
  screenTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
  },
  // estilos do avatar de topo removidos
  // texto removido conforme pedido
  chatContainer: {
    flex: 1,
    marginTop: 24,
    paddingHorizontal: 16,
  },
  chatArea: {
    flex: 1,
    backgroundColor: '#2F2F2F', // cinza claro
    paddingHorizontal: 16,
    paddingTop: 12,
    // Novo ajuste mínimo: desce só mais um pouco
    marginTop: 136,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    position: 'relative',
    zIndex: 1, // garante que sombras do input apareçam sobre a bottomMask
  },
  chatContent: {
    paddingBottom: 24,
  },
  messageRowSystem: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
    gap: 8,
    marginBottom: 12,
  },
  messageRowUser: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
    marginBottom: 12,
  },
  // marcador removido
  bubble: {
    maxWidth: '78%',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
  },
  bubbleUser: {
    backgroundColor: '#E76F51',
    alignSelf: 'flex-end',
    borderTopRightRadius: 4,
  },
  bubbleSystem: {
    backgroundColor: '#2A2A2A',
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 4, // mesma quina (4) agora no canto inferior esquerdo
  },
  avatarSmall: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#2A2A2A',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
  },
  // removidos tail e wrapper para um visual mais limpo e colado ao avatar
  avatarSmallImage: {
    width: '100%',
    height: '100%',
  },
  bubbleText: {
    color: '#FFFFFF',
    fontSize: 15,
    lineHeight: 20,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
    paddingTop: 8,
    marginTop: 8,
    marginBottom: 8,
    // Sombra para destacar o campo (iOS + Android)
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 }, // sombra ao redor, visível para cima e para baixo
    elevation: 10,
  },
  textInput: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    paddingHorizontal: 12,
    paddingRight: 55, // margem maior para não encostar no botão
    backgroundColor: '#000',
    color: '#fff',
    fontSize: 15,
    // Leve borda translúcida para separar do fundo
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.06)'
  },
  sendOverlay: {
    position: 'absolute',
    right: 12,
    top: 14,
  },
  sendCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E76F51',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomMask: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 40, // cobre a área do indicador (iOS) e garante continuidade do fundo
    backgroundColor: '#2F2F2F',
    zIndex: 0,
  },
});
