import * as Haptics from 'expo-haptics'
import { Image } from 'expo-image'
import { memo, useRef } from 'react'
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import Swipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable'

import { Icon } from '@/shared/components'
import { useAppTheme } from '@/shared/hooks'
import { fonts, palette } from '@/shared/theme'

import { SYNC_LABEL, SYNC_STATUS, type SyncStatus } from '../constants/syncStatus'
import type { CaptureRecord } from '../types'
import { displayIdentifier, toSingleLine } from '../utils/labels'

/**
 * Sync status edge of a row: muted tones so a long list stays calm, with red standing out for
 * failures.
 */
const STATUS_LINE: Record<SyncStatus, string> = {
  [SYNC_STATUS.pending]: `${palette.warning}80`,
  [SYNC_STATUS.synced]: `${palette.success}99`,
  [SYNC_STATUS.failed]: palette.danger,
}

type Props = {
  record: CaptureRecord
  onPress: (record: CaptureRecord) => void
  onLongPress: (record: CaptureRecord) => void
  onDelete: (record: CaptureRecord) => void
  onSwipeOpen: (methods: SwipeableMethods) => void
}

export const RecordRow = memo(function RecordRow({
  record,
  onPress,
  onLongPress,
  onDelete,
  onSwipeOpen,
}: Props) {
  const { colors } = useAppTheme()
  const time = new Date(record.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  const swipeable = useRef<SwipeableMethods>(null)

  return (
    <Swipeable
      ref={swipeable}
      friction={2}
      rightThreshold={40}
      childrenContainerStyle={{ backgroundColor: colors.card }}
      onSwipeableWillOpen={() => {
        void Haptics.selectionAsync()
        if (swipeable.current) onSwipeOpen(swipeable.current)
      }}
      renderRightActions={(_progress, _translation, methods) => (
        <DeleteAction
          onPress={() => {
            methods.close()
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
            onDelete(record)
          }}
        />
      )}
    >
      <Pressable
        onPress={() => onPress(record)}
        onLongPress={() => onLongPress(record)}
        android_ripple={{ color: colors.border }}
        style={({ pressed }) => [styles.row, pressed && Platform.OS === 'ios' && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={`${displayIdentifier(record)}, ${SYNC_LABEL[record.sync.status]}`}
      >
        <View style={[styles.status, { backgroundColor: STATUS_LINE[record.sync.status] }]} />
        <View>
          {record.photos[0] ? (
            <Image source={{ uri: record.photos[0] }} style={styles.thumb} contentFit="cover" />
          ) : (
            <View style={[styles.thumb, { backgroundColor: colors.border }]} />
          )}
          {record.photos.length > 1 && (
            <View style={styles.count} accessibilityLabel={`${record.photos.length} photos`}>
              <Text style={styles.countText}>{record.photos.length}</Text>
            </View>
          )}
        </View>
        <View style={styles.body}>
          <Text
            style={[styles.identifier, { color: colors.text }, !record.identifier && styles.missing]}
            numberOfLines={2}
          >
            {displayIdentifier(record)}
          </Text>
          <Text style={styles.meta}>
            {record.format || 'Label only'} · {time}
          </Text>
          {!!record.transcription.trim() && (
            <Text style={[styles.transcription, { color: colors.text }]} numberOfLines={1}>
              {toSingleLine(record.transcription)}
            </Text>
          )}
        </View>
      </Pressable>
    </Swipeable>
  )
})

function DeleteAction({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.delete, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel="Delete record"
    >
      <Icon name="delete" size={22} color="#fff" />
      <Text style={styles.deleteText}>Delete</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 12, gap: 10 },
  pressed: { opacity: 0.6 },
  status: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
  delete: {
    width: 88,
    backgroundColor: palette.danger,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  deleteText: { color: '#fff', fontWeight: '600', fontSize: 13 },
  thumb: { width: 48, height: 48, borderRadius: 8 },
  count: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  body: { flex: 1 },
  identifier: { fontFamily: fonts.mono, fontSize: 15 },
  missing: { fontStyle: 'italic', color: palette.muted },
  meta: { color: palette.muted, fontSize: 13 },
  transcription: { marginTop: 4, fontSize: 13, opacity: 0.8 },
})
