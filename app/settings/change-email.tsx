import Octicons from '@expo/vector-icons/Octicons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, SafeAreaView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

export default function ChangeEmailScreen() {
  const router = useRouter();
  const [currentEmail, setCurrentEmail] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [currentFocused, setCurrentFocused] = useState(false);
  const [newFocused, setNewFocused] = useState(false);

  const goBack = () => {
    router.replace('/settings');
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Máscara superior para o título */}
      <View style={styles.topMask} pointerEvents="none" />

      {/* Voltar */}
      <TouchableOpacity style={styles.backBtn} onPress={goBack} accessibilityLabel="Voltar">
        <Octicons name="chevron-left" size={28} color="#FFFFFF" />
      </TouchableOpacity>

      {/* Título */}
      <View style={styles.titleOverlay} pointerEvents="none">
        <Text style={styles.screenTitle}>Troque o seu e-mail</Text>
      </View>

      <KeyboardAvoidingKeyboardWrapper>
        <View style={styles.content}>
          <View style={styles.topSpacer} />
          <View style={styles.fieldBlock}>
            <TextInput
              style={[
                styles.textInput,
                currentFocused && styles.focusedBorder,
              ]}
              value={currentEmail}
              onChangeText={setCurrentEmail}
              placeholder="e-mail atual"
              placeholderTextColor="#999"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              onFocus={() => setCurrentFocused(true)}
              onBlur={() => setCurrentFocused(false)}
              selectionColor="#F5F5F5"
            />
          </View>

          <View style={styles.fieldBlock}>
            <TextInput
              style={[
                styles.textInput,
                newFocused && styles.focusedBorder,
              ]}
              value={newEmail}
              onChangeText={setNewEmail}
              placeholder="novo e-mail"
              placeholderTextColor="#999"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              onFocus={() => setNewFocused(true)}
              onBlur={() => setNewFocused(false)}
              selectionColor="#F5F5F5"
            />
          </View>

          <View style={{ height: 140 }} />
        </View>
        {/* Botão inferior */}
        <View style={styles.bottomContainer}>
          <TouchableOpacity style={styles.button} activeOpacity={0.9} onPress={() => {}}>
            <Text style={styles.buttonText}>Avançar</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingKeyboardWrapper>
    </SafeAreaView>
  );
}

function KeyboardAvoidingKeyboardWrapper({ children }: { children: React.ReactNode }) {
  if (Platform.OS === 'ios') {
    return (
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={24}>
        {children}
      </KeyboardAvoidingView>
    );
  }
  return <>{children}</>;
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
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 24,
  },
  topSpacer: {
    height: 200,
  },
  fieldBlock: {
    marginBottom: 16,
  },
  inputLabel: {
    color: 'rgba(245,245,245,0.7)',
    fontSize: 15,
    fontWeight: '400',
    marginBottom: 8,
    marginLeft: 4,
    alignSelf: 'flex-start',
  },
  textInput: {
    backgroundColor: '#2A2A2A',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 10,
    fontSize: 16,
    color: '#F5F5F5',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  focusedBorder: {
    borderColor: '#F5F5F5',
    borderWidth: 1,
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 48,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  button: {
    width: 280,
    height: 60,
    backgroundColor: '#fff',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: -3,
  },
  buttonText: {
    color: '#000',
    fontSize: 18,
    fontWeight: 'bold',
  },
});