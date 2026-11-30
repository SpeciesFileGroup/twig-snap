import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'

import { isAwaitingSync, useRecords } from '@/features/records'
import { Icon } from '@/shared/components'
import { useAppTheme } from '@/shared/hooks'
import { palette } from '@/shared/theme'

import { syncAndReport } from '../services/syncAndReport'
import { useSyncStatus } from '../store'

/**
 * Pending count with the manual sync button (records are never synced automatically).
 * Problems are reported when the user syncs, not kept on screen.
 */
export function SyncStatusBar() {
  const { colors } = useAppTheme()
  const phase = useSyncStatus((s) => s.phase)
  // Records without photos can't be sent, so they don't count
  const pending = useRecords((s) => s.records.filter(isAwaitingSync).length)

  if (!pending) return null

  const syncing = phase === 'syncing'
  const tone = phase === 'blocked' || phase === 'error' ? palette.danger : palette.warning
  const text = syncing ? 'Syncing…' : `${pending} pending`

  return (
    <View style={[styles.bar, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
      <View style={[styles.dot, { backgroundColor: syncing ? palette.success : tone }]} />
      <Text style={[styles.text, { color: colors.text }]} numberOfLines={2}>
        {text}
      </Text>
      <Pressable
        onPress={() => void syncAndReport()}
        disabled={syncing}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Sync now"
        accessibilityState={{ disabled: syncing, busy: syncing }}
      >
        {({ pressed }) =>
          syncing ? (
            <ActivityIndicator size="small" />
          ) : (
            <View style={{ opacity: pressed ? 0.5 : 1 }}>
              <Icon name="sync" size={20} color={colors.text} />
            </View>
          )
        }
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  text: { flex: 1, fontSize: 13 },
})
