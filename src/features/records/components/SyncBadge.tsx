import { StyleSheet, Text, View } from 'react-native'

import { palette } from '@/shared/theme'

import type { RecordSync } from '../types'

export const SYNC_LABEL = { pending: 'Pending', synced: 'Synced', failed: 'Failed' } as const
export const SYNC_COLOR = {
  pending: palette.warning,
  synced: palette.success,
  failed: palette.danger,
} as const

export function SyncBadge({ sync }: { sync: RecordSync }) {
  const color = SYNC_COLOR[sync.status]
  return (
    <View
      style={[styles.chip, { backgroundColor: `${color}1f` }]}
      accessibilityLabel={`Sync status: ${SYNC_LABEL[sync.status]}`}
    >
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.text, { color }]}>{SYNC_LABEL[sync.status]}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  text: { fontSize: 12, fontWeight: '600' },
})
