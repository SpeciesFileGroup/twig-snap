import { Pressable, StyleSheet, Text, View } from 'react-native'

import { useAppTheme } from '@/shared/hooks'
import { fonts, palette } from '@/shared/theme'

import { SYNC_STATUS } from '../constants/syncStatus'
import { isSynced } from '../store'
import type { CaptureRecord } from '../types'
import { SyncBadge } from './SyncBadge'
import { displayIdentifier } from '../utils/labels'

type Props = { record: CaptureRecord; onRetrySync?: () => void }

export function RecordHeader({ record, onRetrySync }: Props) {
  const { colors } = useAppTheme()
  const created = new Date(record.createdAt).toLocaleString([], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
  const meta = [record.format, created].filter(Boolean).join(' · ')

  return (
    <View style={styles.container}>
      <Text
        selectable
        style={[styles.identifier, { color: colors.text }, !record.identifier && styles.missing]}
      >
        {displayIdentifier(record)}
      </Text>

      <Text style={styles.meta}>{meta}</Text>

      <View style={styles.syncRow}>
        <SyncBadge sync={record.sync} />
        {record.sync.syncedAt && (
          <Text style={styles.meta}>{new Date(record.sync.syncedAt).toLocaleString()}</Text>
        )}
      </View>
      {!record.photos.length && !isSynced(record) && (
        <Text style={styles.meta}>Add a photo to sync: TaxonWorks needs an image of the specimen.</Text>
      )}
      {record.remote?.collectionObjectId != null && (
        <Text style={styles.meta} selectable>
          TaxonWorks collection object {record.remote.collectionObjectId}. Later changes to the identifier or
          transcription stay on this device; new photos are added to it.
        </Text>
      )}
      {!!record.remote?.ignored.length && (
        <Text style={styles.meta}>Not applied in TaxonWorks: {record.remote.ignored.join(', ')}</Text>
      )}
      {record.sync.status === SYNC_STATUS.failed && (
        <View style={styles.syncError}>
          {record.sync.error && <Text style={styles.meta}>{record.sync.error}</Text>}
          {onRetrySync && <TextButton label="Retry" onPress={onRetrySync} />}
        </View>
      )}
    </View>
  )
}

function TextButton({ label, onPress }: { label: string; onPress: () => void }) {
  const { colors } = useAppTheme()
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button">
      {({ pressed }) => (
        <Text style={[styles.textButton, { color: colors.text, opacity: pressed ? 0.5 : 1 }]}>{label}</Text>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  container: { gap: 6 },
  identifier: { fontFamily: fonts.mono, fontSize: 20, fontWeight: '700' },
  missing: { fontStyle: 'italic', fontWeight: '400', color: palette.muted },
  meta: { color: palette.muted, fontSize: 13 },
  syncRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  syncError: { flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  textButton: { fontSize: 15, fontWeight: '600' },
})
