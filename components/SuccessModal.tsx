import Octicons from '@expo/vector-icons/Octicons';
import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Easing,
  Image,
  ImageSourcePropType,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

interface SuccessModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  message?: string;
  buttonText?: string;
  isLoading?: boolean;
  isError?: boolean;
  isEmailAlreadyRegistered?: boolean;
  onGoToRegister?: () => void;
  onGoToLogin?: () => void;
  messageBold?: boolean;
  messageLarge?: boolean;
  // Variante de layout para sucesso: mensagem em cima, check abaixo, e logo abaixo do check
  successVariant?: 'messageCheckLogo';
  successLogoSource?: ImageSourcePropType;
  // Variante loader com Chef no centro e círculo girando
  // Ignora title/message e exibe apenas a animação
  // Use quando desejar transitar para próxima tela após um curto período
  // Ex.: successVariant="chefLoader"
  loaderVariant?: 'chefLoader';
  // Sinaliza para executar animação de saída do loader do Chef
  loaderShouldExit?: boolean;
  // Callback chamado ao finalizar a animação de saída
  onLoaderExitComplete?: () => void;
  // Resultado para mostrar após chef sair (sucesso ou erro)
  showResultIcon?: boolean;
}

const { width } = Dimensions.get('window');

export default function SuccessModal({
  visible,
  onClose,
  title = 'Sucesso!',
  message = 'Sua conta foi criada com sucesso!',
  buttonText,
  isLoading = false,
  isError = false,
  isEmailAlreadyRegistered = false,
  onGoToRegister,
  onGoToLogin,
  messageBold = false,
  messageLarge = false,
  successVariant,
  successLogoSource,
  loaderVariant,
  loaderShouldExit,
  onLoaderExitComplete,
  showResultIcon = false,
}: SuccessModalProps) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const rotateLoopRef = useRef<Animated.CompositeAnimation | null>(null);
  const pulseLoopRef = useRef<Animated.CompositeAnimation | null>(null);
  const loaderInnerScale = useRef(new Animated.Value(1)).current;
  const loaderInnerOpacity = useRef(new Animated.Value(1)).current;
  const resultIconScale = useRef(new Animated.Value(0)).current;
  const resultIconOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      // Definir valores iniciais imediatamente
      fadeAnim.setValue(1);
      scaleAnim.setValue(loaderVariant === 'chefLoader' ? 1 : 0.8);

      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: loaderVariant === 'chefLoader' ? 0 : 300,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 100,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 0.8,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, fadeAnim, scaleAnim]);

  // Efeitos para o loader do Chef (círculo girando + pulsar)
  useEffect(() => {
    const isChefLoader = visible && loaderVariant === 'chefLoader';
    if (isChefLoader) {
      rotateAnim.setValue(0);
      pulseAnim.setValue(0);
      loaderInnerScale.setValue(1);
      loaderInnerOpacity.setValue(1);

      rotateLoopRef.current = Animated.loop(
        Animated.timing(rotateAnim, {
          toValue: 1,
          duration: 1200,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      );
      pulseLoopRef.current = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 600,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 0,
            duration: 600,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      );
      rotateLoopRef.current.start();
      pulseLoopRef.current.start();
    }

    return () => {
      // parar loops ao esconder
      if (rotateLoopRef.current) rotateLoopRef.current.stop();
      if (pulseLoopRef.current) pulseLoopRef.current.stop();
    };
  }, [visible, loaderVariant, rotateAnim, pulseAnim]);

  // Animação de saída do loader do Chef
  useEffect(() => {
    if (visible && loaderVariant === 'chefLoader' && loaderShouldExit) {
      // interrompe rotações e pulsos e anima fade/scale do conteúdo
      if (rotateLoopRef.current) rotateLoopRef.current.stop();
      if (pulseLoopRef.current) pulseLoopRef.current.stop();
      
      Animated.sequence([
        // Fade out do chef
        Animated.parallel([
          Animated.timing(loaderInnerOpacity, {
            toValue: 0,
            duration: 260,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(loaderInnerScale, {
            toValue: 0.8,
            duration: 260,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
        // Mostra ícone de resultado se solicitado
        ...(showResultIcon ? [
          Animated.parallel([
            Animated.spring(resultIconScale, {
              toValue: 1,
              tension: 80,
              friction: 8,
              useNativeDriver: true,
            }),
            Animated.timing(resultIconOpacity, {
              toValue: 1,
              duration: 200,
              useNativeDriver: true,
            }),
          ]),
          // Aguarda um pouco antes de fechar
          Animated.delay(800),
        ] : []),
      ]).start(({ finished }) => {
        if (finished) {
          // Reset das animações do ícone
          resultIconScale.setValue(0);
          resultIconOpacity.setValue(0);
          onLoaderExitComplete && onLoaderExitComplete();
        }
      });
    }
  }, [visible, loaderVariant, loaderShouldExit, loaderInnerOpacity, loaderInnerScale, showResultIcon, resultIconScale, resultIconOpacity, onLoaderExitComplete]);

  // Auto-close quando isError=true após 2 segundos ou "Contrato enviado" após 1 segundo
  useEffect(() => {
    if (!visible) return;
    
    if (title === 'Contrato enviado') {
      const timer = setTimeout(() => {
        onClose();
      }, 1000);
      return () => clearTimeout(timer);
    }
    
    if (isError && !isLoading) {
      const timer = setTimeout(() => {
        onClose();
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [visible, isError, isLoading, onClose, title]);

  return visible ? (
    <Modal
      transparent={true}
      visible={visible}
      animationType="none"
      statusBarTranslucent
      onRequestClose={isLoading ? undefined : onClose}
    >
      <View style={styles.overlayBase}>
        <Animated.View
          style={[
            styles.overlay,
            {
              opacity: fadeAnim,
            },
          ]}
        >
          <Animated.View
            style={[
              loaderVariant === 'chefLoader' ? styles.transparentContainer : (isError ? styles.transparentContainer : styles.modalContainer),
              {
                transform: [{ scale: scaleAnim }],
                opacity: fadeAnim,
              },
            ]}
          >
            {loaderVariant === 'chefLoader' ? (
              // Loader do Chef: só animação (sem título/mensagem)
              <View style={styles.loaderContainer}>
                <Animated.View style={[styles.loaderInnerContainer, { opacity: loaderInnerOpacity, transform: [{ scale: loaderInnerScale }] }]}>
                  <View style={styles.loaderRingBase} />
                  <Animated.View
                    style={[
                      styles.loaderRingSpinner,
                      {
                        transform: [
                          {
                            rotate: rotateAnim.interpolate({
                              inputRange: [0, 1],
                              outputRange: ['0deg', '360deg'],
                            }),
                          },
                        ],
                        opacity: fadeAnim,
                      },
                    ]}
                  />
                  {successLogoSource ? (
                    <Animated.Image
                      source={successLogoSource}
                      resizeMode="contain"
                      style={[
                        styles.loaderLogo,
                        {
                          transform: [
                            { translateX: -1 },
                            { translateY: 2 },
                            {
                              scale: pulseAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [0.92, 1.06],
                              }),
                            },
                          ],
                          opacity: fadeAnim,
                        },
                      ]}
                    />
                  ) : null}
                </Animated.View>
                {/* Ícone de resultado (sucesso ou erro) */}
                {showResultIcon && (
                  <Animated.View style={[styles.resultIconContainer, { opacity: resultIconOpacity, transform: [{ scale: resultIconScale }] }]}>
                    {isError ? (
                      <Octicons name="x" size={80} color="#FF4141" />
                    ) : (
                      <Octicons name="check" size={80} color="#4CAF50" />
                    )}
                  </Animated.View>
                )}
              </View>
            ) : (successVariant === 'messageCheckLogo') ? (
              <>
                {title && title.trim() !== '' ? (
                  <Text style={styles.title}>{title}</Text>
                ) : null}
                {message && message.trim() !== '' && (
                  <Text style={[
                    styles.message,
                    messageBold && styles.messageBold,
                    messageLarge && styles.messageLarge,
                  ]}>{message}</Text>
                )}
                <View style={[styles.iconContainer, { marginTop: 0, marginBottom: 16 }]}> 
                  <Octicons name={isError ? 'x' : 'check'} size={60} color={isError ? '#FF4141' : '#4CAF50'} />
                </View>
                {successLogoSource ? (
                  <Image source={successLogoSource} style={styles.successLogo} resizeMode="contain" />
                ) : null}
              </>
            ) : (
              <>
                {title === 'Contrato enviado' ? (
                  <>
                    <View style={styles.iconContainer}>
                      <Octicons name="check" size={60} color="#4CAF50" />
                    </View>
                    
                    <Text style={styles.title}>{title}</Text>
                  </>
                ) : (
                  <>
                    <TouchableOpacity
                      style={styles.closeButton}
                      onPress={onClose}
                      activeOpacity={0.7}
                    >
                      <Octicons name="x" size={24} color="#FFFFFF" />
                    </TouchableOpacity>
                    
                    {title && title.trim() !== '' ? (
                      <Text style={styles.title}>{title}</Text>
                    ) : null}
                  </>
                )}
                
                {title !== 'Contrato enviado' && !isError && !isLoading && (
                  <View style={styles.iconContainer}>
                    <Octicons name="check" size={60} color="#4CAF50" />
                  </View>
                )}
                {isError && !isLoading && (
                  <View style={styles.iconContainerError}>
                    <Octicons name="x" size={80} color="#FF4141" />
                  </View>
                )}
                {isLoading && (
                  <View style={styles.iconContainer}>
                    <ActivityIndicator size={60} color="#4CAF50" />
                  </View>
                )}
                
                {!isError && message && message.trim() !== '' && (
                  <Text style={[
                    styles.message,
                    messageBold && styles.messageBold,
                    messageLarge && styles.messageLarge,
                  ]}>{message}</Text>
                )}
              </>
            )}
            
            {isEmailAlreadyRegistered ? (
              <View style={styles.buttonContainer}>
                <TouchableOpacity
                  style={styles.button}
                  onPress={onGoToRegister}
                  activeOpacity={0.8}
                >
                  <Text style={styles.buttonText}>Trocar E-mail</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[styles.button, styles.secondaryButton]}
                  onPress={onGoToLogin}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.buttonText, styles.secondaryButtonText]}>Fazer Login</Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </Animated.View>
        </Animated.View>
      </View>
    </Modal>
  ) : null;
}

const styles = StyleSheet.create({
  overlayBase: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalContainer: {
    backgroundColor: '#2A2A2A',
    borderRadius: 20,
    padding: 30,
    alignItems: 'center',
    maxWidth: width * 0.85,
    minWidth: width * 0.75,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
    position: 'relative',
  },
  transparentContainer: {
    backgroundColor: 'transparent',
    padding: 0,
    alignItems: 'center',
    position: 'relative',
  },
  closeButton: {
    position: 'absolute',
    top: 16,
    left: 16,
    padding: 4,
    zIndex: 10,
  },
  iconContainer: {
    marginBottom: 20,
  },
  iconContainerError: {
    marginBottom: 0,
  },
  successLogo: {
    width: 120,
    height: 120,
    marginTop: 4,
  },
  loaderContainer: {
    width: 160,
    height: 160,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  loaderInnerContainer: {
    width: 120,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loaderRingBase: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 4,
    borderColor: 'rgba(245,245,245,0.15)',
  },
  loaderRingSpinner: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 4,
    borderTopColor: '#E76F51',
    borderRightColor: 'transparent',
    borderBottomColor: 'transparent',
    borderLeftColor: 'transparent',
    backgroundColor: 'transparent',
  },
  loaderLogo: {
    width: 80,
    height: 80,
  },
  resultIconContainer: {
    position: 'absolute',
    width: 160,
    height: 160,
    justifyContent: 'center',
    alignItems: 'center',
    top: 0,
    left: 0,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 20,
  },
  message: {
    fontSize: 16,
    color: 'rgba(245, 245, 245, 0.8)',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 30,
  },
  messageBold: {
    fontWeight: 'bold',
  },
  messageLarge: {
    fontSize: 22,
    lineHeight: 28,
    color: '#FFFFFF',
  },
  buttonContainer: {
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    gap: 15,
  },
  button: {
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingHorizontal: 40,
    paddingVertical: 15,
    minWidth: 120,
    width: '100%',
  },
  buttonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#fff',
  },
  secondaryButtonText: {
    color: '#fff',
  },
  buttonDisabled: {
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
  },
  buttonTextDisabled: {
    color: 'rgba(0, 0, 0, 0.5)',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginBottom: 16,
    paddingBottom: 4,
  },
  closeButtonInline: {
    padding: 4,
  },
  headerSeparator: {
    height: 1,
    backgroundColor: '#3A3A3A',
    width: '100%',
    marginBottom: 20,
  },
});
