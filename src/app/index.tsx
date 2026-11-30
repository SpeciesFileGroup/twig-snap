import { router, Stack, useFocusEffect } from 'expo-router'
import { useHeaderHeight } from 'expo-router/react-navigation'
import { useCallback, useState } from 'react'
import { Platform, StyleSheet, View } from 'react-native'

import { CaptureBar } from '@/features/capture'
import { RecordList } from '@/features/records'
import { SyncStatusBar } from '@/features/sync'
import { IconButton, setToastBottom } from '@/shared/components'
import { useAppTheme } from '@/shared/hooks'

export default function HomeRoute() {
  const { colors } = useAppTheme()
  const headerHeight = useHeaderHeight()
  const topInset = Platform.OS === 'ios' ? headerHeight : 0
  const [barHeight, setBarHeight] = useState(0)

  useFocusEffect(
    useCallback(() => {
      setToastBottom(barHeight ? barHeight + 8 : null)
      return () => setToastBottom(null)
    }, [barHeight]),
  )

  return (
    <View style={[styles.fill, { backgroundColor: colors.card, paddingTop: topInset }]}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />
          ),
        }}
      />
      <SyncStatusBar />
      <View style={styles.fill}>
        <RecordList bottomInset={barHeight} />
      </View>
      <CaptureBar onAdd={() => router.push('/capture')} onHeightChange={setBarHeight} />
    </View>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
})

export { ScreenError as ErrorBoundary } from '@/shared/components'
