import React from 'react';
import {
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
}

const CustomSelect: React.FC<CustomSelectProps> = ({ visible, onClose, options, value, onSelect, title, highlightText, highlightColor = '#E76F51', showSeparators = false, separatorColor = 'rgba(245,245,245,0.15)' }) => {
  const Separator = () => <View style={[styles.itemSeparator, { backgroundColor: separatorColor }]} />;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.modalOverlay} />
      </TouchableWithoutFeedback>
      <View style={styles.modalContainer}>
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
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.modalOption, value === item.value && styles.modalOptionSelected]}
              onPress={() => {
                onSelect(item.value);
                onClose();
              }}
            >
              <Text style={[styles.modalOptionText, value === item.value && styles.modalOptionTextSelected]}>{item.label}</Text>
              {item.description ? (
                <Text style={styles.modalOptionDescription}>{item.description}</Text>
              ) : null}
            </TouchableOpacity>
          )}
        />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContainer: {
    position: 'absolute',
    top: '30%',
    left: '8%',
    right: '8%',
    backgroundColor: '#232323',
    borderRadius: 16,
    padding: 24,
    zIndex: 10,
    maxHeight: '50%',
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
});

export default CustomSelect;
