import AntDesign from '@expo/vector-icons/AntDesign';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View
} from 'react-native';

interface Option {
  label: string;
  value: string;
  description?: string;
}

interface CustomSelectProps {
  visible: boolean;
  onClose: () => void;
  options: Option[];
  value: string;
  onSelect: (value: string) => void;
  title: string;
  highlightText?: string;
  highlightColor?: string;
  showSeparators?: boolean;
  separatorColor?: string;
  requireConfirm?: boolean;
  confirmButtonLabel?: string;
  fitContent?: boolean; // Deixa o modal apenas com espaço necessário para conteúdo
  showConfirmWhenSelectedOnly?: boolean; // Renderiza o botão apenas após selecionar
  autoCloseOnSelectDelayMs?: number; // Fecha automaticamente após selecionar (ms)
  centerModal?: boolean; // Centraliza o modal na tela
}

const CustomSelect: React.FC<CustomSelectProps> = ({ visible, onClose, options, value, onSelect, title, highlightText, highlightColor = '#E76F51', showSeparators = false, separatorColor = 'rgba(245,245,245,0.15)', requireConfirm = false, confirmButtonLabel = 'Selecionar', fitContent = false, showConfirmWhenSelectedOnly = false, autoCloseOnSelectDelayMs, centerModal = false }) => {
  const Separator = () => <View style={[styles.itemSeparator, { backgroundColor: separatorColor }]} />;
  const [pendingValue, setPendingValue] = useState<string>(value);
  const hasSelection = !!pendingValue;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const checkOpacity = useRef(new Animated.Value(0)).current;
  // Animação de entrada/saída do container
  const appearOpacity = useRef(new Animated.Value(1)).current;
  const appearScale = useRef(new Animated.Value(1)).current;
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (visible) {
      // Ao abrir o modal, sincroniza o valor atual e reseta animações
      setPendingValue(value);
      checkOpacity.setValue(0);
      scaleAnim.setValue(1);
      // Limpa timeout apenas no momento da abertura (não em toda mudança de value)
      if (closeTimeoutRef.current) {
        clearTimeout(closeTimeoutRef.current);
        closeTimeoutRef.current = null;
      }
      // Animação de entrada
      appearOpacity.setValue(0);
      appearScale.setValue(0.98);
      Animated.parallel([
        Animated.timing(appearOpacity, { toValue: 1, duration: 150, useNativeDriver: true }),
        Animated.spring(appearScale, { toValue: 1, useNativeDriver: true })
      ]).start();
    }
    // Intencionalmente não incluímos `value` nas deps para não cancelar o timeout ao selecionar
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  useEffect(() => {
    if (requireConfirm) {
      if (hasSelection) {
        // Animação de sucesso ao selecionar: pulso + aparecer check
        Animated.parallel([
          Animated.sequence([
            Animated.timing(scaleAnim, { toValue: 1.06, duration: 120, useNativeDriver: true }),
            Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true })
          ]),
          Animated.timing(checkOpacity, { toValue: 1, duration: 180, useNativeDriver: true })
        ]).start();
      } else {
        // Sem seleção, esconder check e resetar escala
        checkOpacity.setValue(0);
        scaleAnim.setValue(1);
      }
    }
  }, [hasSelection, requireConfirm, scaleAnim, checkOpacity]);

  // Limpa timeout quando modal for fechado
  useEffect(() => {
    if (!visible && closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  }, [visible]);

  const handleClose = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    Animated.parallel([
      Animated.timing(appearOpacity, { toValue: 0, duration: 160, useNativeDriver: true }),
      Animated.timing(appearScale, { toValue: 0.98, duration: 160, useNativeDriver: true })
    ]).start(() => {
      onClose();
    });
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={handleClose}>
        <View style={styles.modalOverlay} />
      </TouchableWithoutFeedback>
      {centerModal ? (
        <View style={styles.centerWrapper}>
          <Animated.View style={[
            styles.modalContainerCentered,
            { opacity: appearOpacity, transform: [{ scale: appearScale }] }
          ]}>
            {/* Título com destaque opcional */}
            {highlightText ? (
              <Text style={styles.modalTitle}>
                {title}
                {"\n"}
                <Text style={{ color: highlightColor }}>{highlightText}</Text>
              </Text>
            ) : (
              <Text style={styles.modalTitle}>{title}</Text>
            )}
            <View style={styles.modalSeparator} />
            <FlatList
              data={options}
              keyExtractor={item => item.value}
              ItemSeparatorComponent={showSeparators ? Separator : undefined}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: requireConfirm ? ((showConfirmWhenSelectedOnly && !hasSelection) ? 8 : 72) : 8 }}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.modalOption,
                    ((requireConfirm || autoCloseOnSelectDelayMs) ? pendingValue === item.value : value === item.value) && styles.modalOptionSelected
                  ]}
                  onPress={() => {
                    if (autoCloseOnSelectDelayMs) {
                      onSelect(item.value);
                      setPendingValue(item.value);
                      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
                      closeTimeoutRef.current = setTimeout(() => {
                        handleClose();
                      }, autoCloseOnSelectDelayMs);
                      return;
                    }
                    if (requireConfirm) {
                      setPendingValue(item.value);
                      return;
                    }
                    onSelect(item.value);
                    handleClose();
                  }}
                >
                  <Text style={[
                    styles.modalOptionText,
                    ((requireConfirm || autoCloseOnSelectDelayMs) ? pendingValue === item.value : value === item.value) && styles.modalOptionTextSelected
                  ]}>{item.label}</Text>
                  {item.description ? (
                    <Text style={styles.modalOptionDescription}>{item.description}</Text>
                  ) : null}
                </TouchableOpacity>
              )}
            />
            {requireConfirm && !autoCloseOnSelectDelayMs && (!showConfirmWhenSelectedOnly || hasSelection) && (
              <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
                <TouchableOpacity
                  style={[styles.confirmButton, !hasSelection && styles.confirmButtonDisabled]}
                  onPress={() => {
                    if (pendingValue) {
                      onSelect(pendingValue);
                      handleClose();
                    }
                  }}
                  activeOpacity={hasSelection ? 0.8 : 1}
                  disabled={!hasSelection}
                >
                  {hasSelection ? (
                    <Animated.View style={styles.confirmContent}>
                      <Animated.View style={{ opacity: checkOpacity, marginRight: 8 }}>
                        <AntDesign name="check-circle" size={18} color="#22c55e" />
                      </Animated.View>
                      <Text style={styles.confirmButtonText}>pronto</Text>
                    </Animated.View>
                  ) : null}
                </TouchableOpacity>
              </Animated.View>
            )}
          </Animated.View>
        </View>
      ) : (
        <Animated.View style={[
          styles.modalContainer,
          fitContent && { top: '18%', maxHeight: undefined },
          { opacity: appearOpacity, transform: [{ scale: appearScale }] }
        ]}>
          {/* Título com destaque opcional */}
          {highlightText ? (
            <Text style={styles.modalTitle}>
              {title}
              {"\n"}
              <Text style={{ color: highlightColor }}>{highlightText}</Text>
            </Text>
          ) : (
            <Text style={styles.modalTitle}>{title}</Text>
          )}
          <View style={styles.modalSeparator} />
          <FlatList
            data={options}
            keyExtractor={item => item.value}
            ItemSeparatorComponent={showSeparators ? Separator : undefined}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: requireConfirm ? ((showConfirmWhenSelectedOnly && !hasSelection) ? 8 : (fitContent ? 8 : 72)) : 8 }}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.modalOption,
                  ((requireConfirm || autoCloseOnSelectDelayMs) ? pendingValue === item.value : value === item.value) && styles.modalOptionSelected
                ]}
                onPress={() => {
                  if (autoCloseOnSelectDelayMs) {
                    onSelect(item.value);
                    setPendingValue(item.value);
                    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
                    closeTimeoutRef.current = setTimeout(() => {
                      handleClose();
                    }, autoCloseOnSelectDelayMs);
                    return;
                  }
                  if (requireConfirm) {
                    setPendingValue(item.value);
                    return;
                  }
                  onSelect(item.value);
                  handleClose();
                }}
              >
                <Text style={[
                  styles.modalOptionText,
                  ((requireConfirm || autoCloseOnSelectDelayMs) ? pendingValue === item.value : value === item.value) && styles.modalOptionTextSelected
                ]}>{item.label}</Text>
                {item.description ? (
                  <Text style={styles.modalOptionDescription}>{item.description}</Text>
                ) : null}
              </TouchableOpacity>
            )}
          />
          {requireConfirm && !autoCloseOnSelectDelayMs && (!showConfirmWhenSelectedOnly || hasSelection) && (
            <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
              <TouchableOpacity
                style={[styles.confirmButton, !hasSelection && styles.confirmButtonDisabled]}
                onPress={() => {
                  if (pendingValue) {
                    onSelect(pendingValue);
                    handleClose();
                  }
                }}
                activeOpacity={hasSelection ? 0.8 : 1}
                disabled={!hasSelection}
              >
                {hasSelection ? (
                  <Animated.View style={styles.confirmContent}>
                    <Animated.View style={{ opacity: checkOpacity, marginRight: 8 }}>
                      <AntDesign name="check-circle" size={18} color="#22c55e" />
                    </Animated.View>
                    <Text style={styles.confirmButtonText}>pronto</Text>
                  </Animated.View>
                ) : null}
              </TouchableOpacity>
            </Animated.View>
          )}
        </Animated.View>
      )}
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  centerWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    position: 'absolute',
    top: '8%',
    left: '8%',
    right: '8%',
    backgroundColor: '#232323',
    borderRadius: 16,
    padding: 24,
    zIndex: 10,
    maxHeight: '82%',
  },
  modalContainerCentered: {
    width: '84%',
    maxHeight: '70%',
    backgroundColor: '#232323',
    borderRadius: 16,
    padding: 24,
  },
  modalTitle: {
    marginLeft: 0,
    marginRight: 0,
    paddingTop: 8,
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  modalSeparator: {
    width: '100%',
    height: 1,
    backgroundColor: 'rgba(245,245,245,0.15)',
    marginBottom: 12,
  },
  modalOption: {
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderRadius: 8,
    marginBottom: 6,
    backgroundColor: 'transparent',
  },
  modalOptionSelected: {
    backgroundColor: '#444',
  },
  modalOptionText: {
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
  },
  modalOptionTextSelected: {
    color: '#E76F51',
    fontWeight: 'bold',
  },
  modalOptionDescription: {
    color: 'rgba(245,245,245,0.8)',
    fontSize: 13,
    marginTop: 6,
    textAlign: 'center',
    lineHeight: 18,
  },
  itemSeparator: {
    width: '100%',
    height: 1,
    marginVertical: 6,
  },
  confirmButton: {
    marginTop: 12,
    backgroundColor: '#fff',
    borderRadius: 10,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmButtonDisabled: {
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  confirmButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: 'bold',
  },
  confirmButtonTextDisabled: {
    color: 'rgba(0,0,0,0.6)',
  },
});

export default CustomSelect;
