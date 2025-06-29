import { AntDesign } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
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
  onGoToLogin
}: SuccessModalProps) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    if (visible) {
      // Definir valores iniciais imediatamente
      fadeAnim.setValue(1);
      scaleAnim.setValue(0.8);

      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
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
              styles.modalContainer,
              {
                transform: [{ scale: scaleAnim }],
                opacity: fadeAnim,
              },
            ]}
          >
            <View style={styles.iconContainer}>
              {isLoading ? (
                <ActivityIndicator size={60} color="#4CAF50" />
              ) : isError ? (
                <AntDesign name="closecircle" size={60} color="#FF4141" />
              ) : (
                <AntDesign name="checkcircle" size={60} color="#4CAF50" />
              )}
            </View>

            <Text style={styles.title}>{title}</Text>
            <Text style={styles.message}>{message}</Text>
            
            {isEmailAlreadyRegistered ? (
              <View style={styles.buttonContainer}>
                <TouchableOpacity
                  style={styles.button}
                  onPress={onGoToRegister}
                  activeOpacity={0.8}
                >
                  <Text style={styles.buttonText}>Voltar ao cadastro</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[styles.button, styles.secondaryButton]}
                  onPress={onGoToLogin}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.buttonText, styles.secondaryButtonText]}>Ir para login</Text>
                </TouchableOpacity>
              </View>
            ) : (buttonText && buttonText.trim() !== '') ? (
              <TouchableOpacity
                style={[styles.button, isLoading && styles.buttonDisabled]}
                onPress={isLoading ? undefined : onClose}
                activeOpacity={isLoading ? 1 : 0.8}
                disabled={isLoading}
              >
                <Text style={[styles.buttonText, isLoading && styles.buttonTextDisabled]}>
                  {buttonText}
                </Text>
              </TouchableOpacity>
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
    backgroundColor: '#1E1E1E',
  },
  overlay: {
    flex: 1,
    backgroundColor: '#1E1E1E',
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
  },
  iconContainer: {
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 10,
  },
  message: {
    fontSize: 16,
    color: 'rgba(245, 245, 245, 0.8)',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 30,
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
});
