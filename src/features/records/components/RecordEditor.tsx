import { ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native'

import { ZoomableImage } from '@/shared/components'
import { useAppTheme } from '@/shared/hooks'
import { fonts, palette } from '@/shared/theme'

export type RecordDraft = { identifier: string; transcription: string }

type Props = {
  photo?: string
  draft: RecordDraft
  onChange: (draft: RecordDraft) => void
}

export function RecordEditor({ photo, draft, onChange }: Props) {
  const { colors } = useAppTheme()
  const { height } = useWindowDimensions()

  return (
    <View style={styles.container}>
      {photo && (
        <ZoomableImage
          key={photo}
          uri={photo}
          style={{ height: height * 0.32, backgroundColor: colors.background }}
          accessibilityLabel="Label photo, pinch to zoom"
        />
      )}
      <ScrollView
        style={styles.fill}
        contentContainerStyle={styles.fields}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.label}>Catalog number</Text>
        <TextInput
          value={draft.identifier}
          onChangeText={(identifier) => onChange({ ...draft, identifier })}
          autoCapitalize="characters"
          autoCorrect={false}
          placeholder="e.g. INHS 123456"
          placeholderTextColor={palette.muted}
          accessibilityLabel="Catalog number"
          style={[styles.identifier, { color: colors.text, borderColor: colors.border }]}
        />

        <Text style={[styles.label, styles.spaced]}>Verbatim label</Text>
        <TextInput
          value={draft.transcription}
          onChangeText={(transcription) => onChange({ ...draft, transcription })}
          multiline
          scrollEnabled={false}
          placeholder="Type the label text as written"
          placeholderTextColor={palette.muted}
          textAlignVertical="top"
          autoCorrect={false}
          autoCapitalize="none"
          accessibilityLabel="Verbatim label"
          style={[styles.transcription, { color: colors.text, borderColor: colors.border }]}
        />
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  fill: { flex: 1 },
  fields: { padding: 20, paddingBottom: 40 },
  label: {
    color: palette.muted,
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  spaced: { marginTop: 20 },
  identifier: {
    fontFamily: fonts.mono,
    fontSize: 17,
    fontWeight: '500',
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: 8,
  },
  transcription: {
    minHeight: 160,
    fontFamily: fonts.mono,
    fontSize: 15,
    lineHeight: 21,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    padding: 12,
  },
})
