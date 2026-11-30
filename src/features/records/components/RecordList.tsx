import { router } from 'expo-router'
import { useCallback, useRef } from 'react'
import { Alert, FlatList, StyleSheet, Text, View } from 'react-native'
import type { SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable'

import { useAppTheme } from '@/shared/hooks'
import { palette } from '@/shared/theme'

import { deleteRecord, useRecords } from '../store'
import type { CaptureRecord } from '../types'
import { RecordRow } from './RecordRow'
import { displayIdentifier } from '../utils/labels'

export function RecordList({ bottomInset = 0 }: { bottomInset?: number }) {
  const { colors } = useAppTheme()
  const records = useRecords((s) => s.records)

  const open = useCallback((record: CaptureRecord) => {
    router.push({ pathname: '/records/[id]', params: { id: record.id } })
  }, [])

  const openRow = useRef<SwipeableMethods | null>(null)
  const handleSwipeOpen = useCallback((methods: SwipeableMethods) => {
    if (openRow.current && openRow.current !== methods) openRow.current.close()
    openRow.current = methods
  }, [])

  const remove = useCallback((record: CaptureRecord) => {
    openRow.current = null
    deleteRecord(record.id)
  }, [])

  const confirmDelete = useCallback((record: CaptureRecord) => {
    Alert.alert('Delete record?', displayIdentifier(record), [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteRecord(record.id) },
    ])
  }, [])

  return (
    <FlatList
      data={records}
      keyExtractor={(r) => r.id}
      onScrollBeginDrag={() => openRow.current?.close()}
      contentContainerStyle={[!records.length && styles.fill, { paddingBottom: bottomInset }]}
      scrollIndicatorInsets={{ bottom: bottomInset }}
      ItemSeparatorComponent={() => <View style={[styles.separator, { backgroundColor: colors.border }]} />}
      ListFooterComponent={
        records.length ? <View style={[styles.separator, { backgroundColor: colors.border }]} /> : undefined
      }
      ListEmptyComponent={
        <View style={styles.empty}>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No records yet</Text>
          <Text style={styles.emptyText}>
            Photograph labels or pick photos from your gallery to read their code and text.
          </Text>
        </View>
      }
      renderItem={({ item }) => (
        <RecordRow
          record={item}
          onPress={open}
          onLongPress={confirmDelete}
          onDelete={remove}
          onSwipeOpen={handleSwipeOpen}
        />
      )}
    />
  )
}

const styles = StyleSheet.create({
  fill: { flexGrow: 1 },
  separator: { height: StyleSheet.hairlineWidth },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 8 },
  emptyTitle: { fontSize: 18, fontWeight: '600' },
  emptyText: { color: palette.muted, textAlign: 'center' },
})
