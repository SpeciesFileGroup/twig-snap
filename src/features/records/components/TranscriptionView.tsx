import { StyleSheet, Text, View } from 'react-native'

import { useAppTheme } from '@/shared/hooks'
import { fonts, palette } from '@/shared/theme'

type Props = { text: string }

export function TranscriptionView({ text }: Props) {
  const { colors } = useAppTheme()
  const trimmed = text.trim()

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: colors.text }]}>Transcription</Text>

      {trimmed ? (
        <Text style={[styles.text, { color: colors.text }]} selectable>
          {trimmed}
        </Text>
      ) : (
        <Text style={styles.muted}>No text yet.</Text>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  title: { fontSize: 15, fontWeight: '600' },
  text: { fontFamily: fonts.mono, fontSize: 13, lineHeight: 19 },
  muted: { color: palette.muted, fontSize: 13 },
})
