import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import { theme } from '../src/theme';

function AuthRedirect() {
  const { user, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!user && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (user && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [user, isLoading, segments]);

  return null;
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <AuthRedirect />
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.colors.primaryDark },
          headerTintColor: theme.colors.textOnDark,
          headerTitleStyle: { fontWeight: '600' },
          contentStyle: { backgroundColor: theme.colors.background },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="pet/add" options={{ title: 'Add Pet', presentation: 'modal' }} />
        <Stack.Screen name="pet/[id]" options={{ title: 'Pet Details', headerBackTitle: 'Back' }} />
        <Stack.Screen name="record/vaccine" options={{ title: 'Vaccine Record', presentation: 'modal' }} />
        <Stack.Screen name="record/allergy" options={{ title: 'Allergy Record', presentation: 'modal' }} />
        <Stack.Screen name="record/medication" options={{ title: 'Medication Record', presentation: 'modal' }} />
      </Stack>
    </AuthProvider>
  );
}
