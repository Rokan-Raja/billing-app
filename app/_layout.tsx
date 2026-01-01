import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { AuthProvider, useAuth } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import { PrinterProvider } from '@/context/PrinterContext';
import { useColorScheme } from '@/hooks/use-color-scheme';

export const unstable_settings = {
  initialRouteName: 'login',
};

function RootLayoutNav() {
  const { token, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(tabs)';
    const onLoginPage = (segments[0] as any) === 'login';

    if (!token && !onLoginPage) {
      router.replace('/login' as any);
    } else if (token && onLoginPage) {
      router.replace('/(tabs)/sales' as any);
    }
  }, [token, isLoading, segments]);

  if (isLoading) {
    return null; // Or a splash screen
  }

  return (
    <Stack>
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="cart" options={{ headerTitle: '', presentation: 'modal' }} />
      <Stack.Screen name="orders/[id]" options={{ headerTitle: '' }} />
      <Stack.Screen name="settings/printer" options={{ headerTitle: 'Printer Settings', presentation: 'modal' }} />
      <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
    </Stack>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <AuthProvider>
      <PrinterProvider>
        <CartProvider>
          <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
            <RootLayoutNav />
            <StatusBar style="auto" />
          </ThemeProvider>
        </CartProvider>
      </PrinterProvider>
    </AuthProvider>
  );
}
