import { Image } from 'expo-image'
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native'

import { BottomSheet, Icon, type SheetAction } from '@/shared/components'
import { useAppTheme } from '@/shared/hooks'
import { fonts, palette } from '@/shared/theme'

import type { DraftPhoto } from '../hooks/useCaptureDraft'

type Props = {
  photo: DraftPhoto | null
  onClose: () => void
  onRetry: (id: string) => void
  onRemove: (id: string) => void
}

const PREVIEW_HEIGHT = 180
const TEXT_MAX_HEIGHT = 200

/** What was read from one photo of the draft (its codes and transcription), with its actions */
export function DraftPhotoSheet({ photo, onClose, onRetry, onRemove }: Props) {
  const { colors } = useAppTheme()

  const actions: SheetAction[] = photo
    ? [
        ...(photo.status === 'failed'
          ? [{ label: 'Analyze again', icon: 'sync' as const, onPress: () => onRetry(photo.id) }]
          : []),
        { label: 'Remove photo', icon: 'delete', destructive: true, onPress: () => onRemove(photo.id) },
      ]
    : []

  const header = photo && (
    <View style={styles.header}>
      <Image
        source={{ uri: photo.uri }}
        style={[styles.preview, { backgroundColor: colors.background }]}
        contentFit="contain"
        accessibilityIgnoresInvertColors
      />
      <PhotoResult photo={photo} />
    </View>
  )

  return (
    <BottomSheet visible={!!photo} onClose={onClose} header={header} actions={actions} dragFromHandleOnly />
  )
}

function PhotoResult({ photo }: { photo: DraftPhoto }) {
  const { colors } = useAppTheme()

  if (photo.status === 'analyzing') {
    return (
      <View style={styles.row}>
        <ActivityIndicator />
        <Text style={styles.muted}>Analyzing…</Text>
      </View>
    )
  }
  if (photo.status === 'failed') {
    return (
      <View style={styles.row}>
        <Icon name="warning" size={18} color={palette.danger} />
        <Text style={[styles.muted, { color: palette.danger }]}>This photo could not be analyzed</Text>
      </View>
    )
  }
  if (photo.status === 'skipped') {
    return <Text style={styles.muted}>Taken without scanning codes or transcribing text</Text>
  }

  const seen = new Set<string>()
  const codes = (photo.analysis?.barcodes ?? []).filter(
    (c) => c.value && !seen.has(c.value) && seen.add(c.value),
  )
  const text = photo.analysis?.text?.trim()

  return (
    <View style={styles.result}>
      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.text }]}>Codes</Text>
        {!photo.readBarcodes ? (
          <Text style={styles.muted}>Code scanning was off</Text>
        ) : codes.length ? (
          codes.map((c) => (
            <Text key={c.value} style={[styles.code, { color: colors.text }]} selectable>
              {c.value}
              {!!c.format && <Text style={styles.muted}>{`  ·  ${c.format}`}</Text>}
            </Text>
          ))
        ) : (
          <Text style={styles.muted}>No code found</Text>
        )}
      </View>

      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.text }]}>Transcription</Text>
        {!photo.readText ? (
          <Text style={styles.muted}>Transcription was off</Text>
        ) : text ? (
          <ScrollView style={styles.textScroll} nestedScrollEnabled>
            <Text style={[styles.text, { color: colors.text }]} selectable>
              {text}
            </Text>
          </ScrollView>
        ) : (
          <Text style={styles.muted}>No text found</Text>
        )}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingBottom: 12, gap: 12 },
  preview: { height: PREVIEW_HEIGHT, borderRadius: 10 },
  result: { gap: 12 },
  section: { gap: 4 },
  label: { fontSize: 15, fontWeight: '600' },
  code: { fontFamily: fonts.mono, fontSize: 14 },
  textScroll: { maxHeight: TEXT_MAX_HEIGHT },
  text: { fontFamily: fonts.mono, fontSize: 13, lineHeight: 19 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  muted: { color: palette.muted, fontSize: 13 },
})
