import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router'
import type { Theme } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { StyleSheet, useColorScheme } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'

import { BrandSplash, HeaderLogo, ToastHost } from '@/shared/components'

SplashScreen.preventAutoHideAsync()

/** The brand's primary color is black (white in dark mode), not the platform blue. */
const lightTheme: Theme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, primary: '#000' } }
const darkTheme: Theme = { ...DarkTheme, colors: { ...DarkTheme.colors, primary: '#fff' } }

export default function RootLayout() {
  const scheme = useColorScheme()

  return (
    <GestureHandlerRootView style={styles.root}>
      <ThemeProvider value={scheme === 'dark' ? darkTheme : lightTheme}>
        <StatusBar style="auto" />
        <Stack>
          <Stack.Screen name="index" options={{ title: 'TaxonWorks', headerTitle: () => <HeaderLogo /> }} />
          <Stack.Screen name="records/[id]" options={{ title: 'Record' }} />
          <Stack.Screen name="settings" options={{ title: 'Settings', presentation: 'modal' }} />
          <Stack.Screen
            name="capture"
            options={{ title: 'New collection object', presentation: 'fullScreenModal', headerShown: false }}
          />
          <Stack.Screen
            name="connect"
            options={{ title: 'Connect to TaxonWorks', presentation: 'fullScreenModal', headerShown: false }}
          />
        </Stack>
        <ToastHost />
        <BrandSplash />
      </ThemeProvider>
    </GestureHandlerRootView>
  )
}

const styles = StyleSheet.create({ root: { flex: 1 } })
