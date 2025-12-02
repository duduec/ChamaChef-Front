import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { AuthProvider } from '../contexts/AuthContext';
import { ChatProvider } from '../contexts/ChatContext';
import { RegisterProvider } from '../contexts/RegisterContext';

// Configura provedores globais e a pilha de navegação
export default function RootLayout() {
  return (
    <AuthProvider>
      <RegisterProvider>
        <ChatProvider>
          <StatusBar style="light" backgroundColor="#1E1E1E" />
          <Stack
            screenOptions={{
              headerShown: false,
              gestureEnabled: false,
              contentStyle: { backgroundColor: '#1E1E1E' },
            }}
          >
            <Stack.Screen name="index" />
            <Stack.Screen name="login" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="user/[id]" />
          </Stack>
        </ChatProvider>
      </RegisterProvider>
    </AuthProvider>
  );
}
