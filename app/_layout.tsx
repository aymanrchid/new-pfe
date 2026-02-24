import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/use-color-scheme';

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="modules" options={{ title: 'Modules', headerBackVisible: false }} />
        <Stack.Screen name="create-module" options={{ title: 'Créer un module' }} />
        <Stack.Screen name="chapters" options={{ title: 'Chapitres' }} />
        <Stack.Screen name="create-chapter" options={{ title: 'Ajouter un chapitre' }} />
        <Stack.Screen name="questions" options={{ title: 'Révision' }} />
        <Stack.Screen name="create-question" options={{ title: 'Créer une question' }} />
        <Stack.Screen name="progress" options={{ title: 'Ma Progression' }} />
        <Stack.Screen name="teacher-stats" options={{ title: 'Statistiques' }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
