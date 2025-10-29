import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '../contexts/AuthContext';
import { RegisterProvider } from '../contexts/RegisterContext';

export default function RootLayout() {
  return (
    <AuthProvider>
      <RegisterProvider>
        <StatusBar style="light" backgroundColor="#1E1E1E" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: '#1E1E1E' },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="login" />
          <Stack.Screen name="register" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="post" />
          <Stack.Screen name="redefinir_senha" />
        </Stack>
      </RegisterProvider>
    </AuthProvider>
  );
}
