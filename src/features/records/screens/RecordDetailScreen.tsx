import { router, Stack, usePreventRemove } from 'expo-router'
import { useHeaderHeight } from 'expo-router/react-navigation'
import { useState } from 'react'
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native'

import { BottomSheet, IconButton, type SheetAction } from '@/shared/components'
import { useAppTheme } from '@/shared/hooks'

import { PhotoCarousel } from '../components/PhotoCarousel'
import { PhotoViewer } from '../components/PhotoViewer'
import { type RecordDraft, RecordEditor } from '../components/RecordEditor'
import { RecordHeader } from '../components/RecordHeader'
import { TranscriptionView } from '../components/TranscriptionView'
import {
  deleteRecord,
  findIdentifierUses,
  removePhoto,
  updateIdentifier,
  updateTranscription,
  useRecords,
} from '../store'
import type { CaptureRecord } from '../types'
import { displayIdentifier } from '../utils/labels'

export type RecordDetailActions = {
  onAddPhotos?: () => void
  onReadText?: (photoUri: string) => void
  readingText?: boolean
  onRetrySync?: () => void
}

export function RecordDetailScreen({ id, ...actions }: { id: string } & RecordDetailActions) {
  const { colors } = useAppTheme()
  const record = useRecords((s) => s.records.find((r) => r.id === id))

  if (!record) {
    return (
      <View style={[styles.center, { backgroundColor: colors.card }]}>
        <Text style={{ color: colors.text }}>Record not found</Text>
      </View>
    )
  }

  return <RecordDetail key={record.id} record={record} {...actions} />
}

function RecordDetail({
  record,
  onAddPhotos,
  onReadText,
  readingText,
  onRetrySync,
}: { record: CaptureRecord } & RecordDetailActions) {
  const { colors } = useAppTheme()
  const headerHeight = useHeaderHeight()

  const [photoIndex, setPhotoIndex] = useState(0)
  const [viewerOpen, setViewerOpen] = useState(false)
  const index = Math.min(photoIndex, Math.max(0, record.photos.length - 1))
  const currentPhoto = record.photos[index]

  const saved: RecordDraft = { identifier: record.identifier, transcription: record.transcription }
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(saved)
  const identifierChanged = draft.identifier.trim() !== saved.identifier
  const textChanged = draft.transcription.trim() !== saved.transcription.trim()
  const dirty = editing && (identifierChanged || textChanged)

  const startEditing = () => {
    setDraft(saved)
    setEditing(true)
  }

  const commit = () => {
    if (identifierChanged) updateIdentifier(record.id, draft.identifier)
    if (textChanged) updateTranscription(record.id, draft.transcription.trim())
    setEditing(false)
  }

  const save = () => {
    const identifier = draft.identifier.trim()
    if (identifierChanged && identifier && findIdentifierUses(identifier, record.id).length) {
      Alert.alert('Identifier already used', `Another record already has ${identifier}. Save anyway?`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Save', onPress: commit },
      ])
      return
    }
    commit()
  }

  const cancelEditing = () => {
    if (!dirty) {
      setEditing(false)
      return
    }
    Alert.alert('Discard changes?', 'Your changes to this record have not been saved.', [
      {
        text: 'Keep editing',
        style: 'cancel',
      },
      {
        text: 'Discard',
        style: 'destructive',
        onPress: () => setEditing(false),
      },
    ])
  }

  usePreventRemove(editing, cancelEditing)

  const confirmDelete = () =>
    Alert.alert('Delete record?', displayIdentifier(record), [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          router.back()
          deleteRecord(record.id)
        },
      },
    ])

  const [menuOpen, setMenuOpen] = useState(false)
  const menuActions: SheetAction[] = [
    {
      label: 'Edit record',
      icon: 'edit',
      onPress: startEditing,
    },
    {
      label: 'Delete record',
      icon: 'delete',
      destructive: true,
      onPress: confirmDelete,
    },
  ]

  if (editing) {
    return (
      <KeyboardAvoidingView
        style={[styles.fill, { backgroundColor: colors.card }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Stack.Screen
          options={{
            title: displayIdentifier(record),
            headerBackVisible: false,
            headerLeft: () => <IconButton icon="close" label="Cancel" onPress={cancelEditing} />,
            headerRight: () => <IconButton icon="check" label="Save" onPress={save} />,
          }}
        />
        {/* The iOS 26 header is translucent and this view doesn't scroll: start below it */}
        <View style={[styles.fill, { paddingTop: Platform.OS === 'ios' ? headerHeight : 0 }]}>
          <RecordEditor photo={currentPhoto} draft={draft} onChange={setDraft} />
        </View>
      </KeyboardAvoidingView>
    )
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: '',
          headerBackVisible: true,
          headerLeft: undefined,
          headerRight: () => (
            <IconButton icon="more" label="More actions" onPress={() => setMenuOpen(true)} />
          ),
        }}
      />
      <ScrollView
        style={{ backgroundColor: colors.card }}
        contentContainerStyle={styles.scroll}
        contentInsetAdjustmentBehavior="automatic"
      >
        <PhotoCarousel
          photos={record.photos}
          index={index}
          onIndexChange={setPhotoIndex}
          onOpen={(i) => {
            setPhotoIndex(i)
            setViewerOpen(true)
          }}
          onAdd={onAddPhotos}
        />

        <View style={styles.content}>
          <RecordHeader record={record} onRetrySync={onRetrySync} />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <TranscriptionView text={record.transcription} />
        </View>
      </ScrollView>

      <PhotoViewer
        photos={record.photos}
        index={viewerOpen ? index : null}
        onIndexChange={setPhotoIndex}
        onClose={() => setViewerOpen(false)}
        onRemove={(uri) => removePhoto(record.id, uri)}
        onReadText={onReadText}
        readingText={readingText}
      />

      <BottomSheet visible={menuOpen} onClose={() => setMenuOpen(false)} actions={menuActions} />
    </>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { paddingBottom: 48 },
  content: { padding: 20, gap: 20 },
  divider: { height: StyleSheet.hairlineWidth },
})
