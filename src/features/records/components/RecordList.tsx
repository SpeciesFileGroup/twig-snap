import { router } from 'expo-router'
import { useCallback, useMemo, useRef, useState } from 'react'
import { Alert, FlatList, StyleSheet, Text, View } from 'react-native'
import type { SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable'

import { useAppTheme } from '@/shared/hooks'
import { palette } from '@/shared/theme'

import { deleteRecord, useRecords } from '../store'
import type { CaptureRecord } from '../types'
import { RecordRow } from './RecordRow'
import { SyncFilterBar } from './SyncFilterBar'
import { SYNC_FILTER, type SyncFilter } from '../constants/syncFilters'
import { displayIdentifier } from '../utils/labels'
import { countBySyncFilter, matchesSyncFilter } from '../utils/syncFilter'

const FILTERED_EMPTY: Record<Exclude<SyncFilter, typeof SYNC_FILTER.all>, { title: string; text: string }> = {
  [SYNC_FILTER.synced]: {
    title: 'No synced records',
    text: 'Records appear here once they are sent to TaxonWorks.',
  },
  [SYNC_FILTER.unsynced]: {
    title: 'Everything is synced',
    text: 'All your records are already in TaxonWorks.',
  },
}

export function RecordList({ bottomInset = 0 }: { bottomInset?: number }) {
  const { colors } = useAppTheme()
  const allRecords = useRecords((s) => s.records)
  const [filter, setFilter] = useState<SyncFilter>(SYNC_FILTER.all)
  const records = useMemo(
    () => (filter === SYNC_FILTER.all ? allRecords : allRecords.filter((r) => matchesSyncFilter(r, filter))),
    [allRecords, filter],
  )
  const counts = useMemo(() => countBySyncFilter(allRecords), [allRecords])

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

  const changeFilter = useCallback((next: SyncFilter) => {
    openRow.current?.close()
    openRow.current = null
    setFilter(next)
  }, [])

  const empty =
    filter === SYNC_FILTER.all || !allRecords.length
      ? {
          title: 'No records yet',
          text: 'Photograph labels or pick photos from your gallery to read their code and text.',
        }
      : FILTERED_EMPTY[filter]

  return (
    <View style={styles.list}>
      {allRecords.length > 0 && <SyncFilterBar value={filter} counts={counts} onChange={changeFilter} />}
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
            <Text style={[styles.emptyTitle, { color: colors.text }]}>{empty.title}</Text>
            <Text style={styles.emptyText}>{empty.text}</Text>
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
    </View>
  )
}

const styles = StyleSheet.create({
  list: { flex: 1 },
  fill: { flexGrow: 1 },
  separator: { height: StyleSheet.hairlineWidth },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 8 },
  emptyTitle: { fontSize: 18, fontWeight: '600' },
  emptyText: { color: palette.muted, textAlign: 'center' },
})
