import React from 'react';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ProfileProvider } from '../context/ProfileContext';
import { Theme } from '../constants/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ProfileProvider>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: Theme.colors.background },
            animation: 'slide_from_right',
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen
            name="browser/[id]"
            options={{
              gestureEnabled: true,
            }}
          />
        </Stack>
      </ProfileProvider>
    </SafeAreaProvider>
  );
}
