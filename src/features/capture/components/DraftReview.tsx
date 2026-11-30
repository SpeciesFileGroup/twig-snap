import { type ReactNode, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import Animated, { SlideInRight, SlideOutRight } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import type { CaptureRecord } from '@/features/records'
import { Icon } from '@/shared/components'
import { useAppTheme } from '@/shared/hooks'
import { fonts, palette } from '@/shared/theme'

import { DraftPhotoSheet } from './DraftPhotoSheet'
import { DraftThumb } from './DraftThumb'
import type { DraftPhoto } from '../hooks/useCaptureDraft'
import { summarizeDraft } from '../utils/draftSummary'
import { suggestFromPhotos } from '../utils/photoSuggestions'

type Props = {
  photos: readonly DraftPhoto[]
  target?: Pick<CaptureRecord, 'identifier' | 'transcription'>
  adding: boolean
  onBack: () => void
  onCommit: () => void
  onRetry: (id: string) => void
  onRemove: (id: string) => void
}

const THUMB = 76

/**
 * Second step of a capture, full screen over the (paused) camera: what will be saved — identifier,
 * transcription, photos — and the button that saves it. Photos can still be checked (tap) or
 * removed (✕) here.
 */
export function DraftReview({ photos, target, adding, onBack, onCommit, onRetry, onRemove }: Props) {
  const { colors } = useAppTheme()
  const insets = useSafeAreaInsets()
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const analyses = photos.flatMap((p) => p.analysis ?? [])
  const { codes, transcription } = summarizeDraft(analyses)

  const keptIdentifier = adding ? target?.identifier : undefined
  const text = adding && target ? suggestFromPhotos(target, analyses).findings.text : transcription

  const analyzing = photos.filter((p) => p.status === 'analyzing').length
  const failed = photos.filter((p) => p.status === 'failed').length
  const photoNotes = [
    analyzing && `${analyzing} still analyzing`,
    failed && `${failed} could not be analyzed`,
  ].filter(Boolean)

  return (
    <Animated.View
      entering={SlideInRight.duration(250)}
      exiting={SlideOutRight.duration(200)}
      style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}
      accessibilityViewIsModal
    >
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Pressable
          onPress={onBack}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Back to the camera"
          style={({ pressed }) => [styles.back, pressed && { opacity: 0.5 }]}
        >
          <Icon name="back" size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          {adding ? `Add to ${target?.identifier || 'record'}` : 'New collection object'}
        </Text>
        <View style={styles.back} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Section label="Identifier">
          {keptIdentifier ? (
            <>
              <Text style={[styles.code, { color: colors.text }]}>{keptIdentifier}</Text>
              <Text style={styles.muted}>
                The record keeps its identifier
                {codes.some((c) => c.value !== keptIdentifier) ? '; other codes found are not used' : ''}
              </Text>
            </>
          ) : codes.length === 1 ? (
            <>
              <Text style={[styles.code, { color: colors.text }]} selectable>
                {codes[0]!.value}
              </Text>
              {!!codes[0]!.format && <Text style={styles.muted}>{codes[0]!.format}</Text>}
            </>
          ) : codes.length > 1 ? (
            <>
              {codes.map((c) => (
                <Text key={c.value} style={[styles.code, { color: colors.text }]} selectable>
                  {c.value}
                </Text>
              ))}
              <Text style={styles.muted}>Several codes found: you will choose which one to use</Text>
            </>
          ) : (
            <Text style={styles.muted}>No code found: the record will have no identifier</Text>
          )}
        </Section>

        <Section label={`Photos (${photos.length})`}>
          {!!photoNotes.length && <Text style={styles.muted}>{photoNotes.join(' · ')}</Text>}
          <View style={styles.grid}>
            {photos.map((p, i) => (
              <DraftThumb
                key={p.id}
                photo={p}
                index={i}
                size={THUMB}
                onPress={() => setSelectedId(p.id)}
                onRemove={() => onRemove(p.id)}
              />
            ))}
          </View>
        </Section>

        <Section label={adding ? 'New transcription text' : 'Transcription'}>
          {text ? (
            <Text style={[styles.text, { color: colors.text }]} selectable>
              {text}
            </Text>
          ) : (
            <Text style={styles.muted}>{adding ? 'No new text' : 'No text'}</Text>
          )}
        </Section>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <Pressable
          onPress={onCommit}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.commit,
            { backgroundColor: colors.text },
            pressed && { opacity: 0.8 },
          ]}
        >
          <Text style={[styles.commitText, { color: colors.card }]}>
            {adding ? 'Add to record' : 'Create record'}
          </Text>
        </Pressable>
      </View>

      <DraftPhotoSheet
        photo={photos.find((p) => p.id === selectedId) ?? null}
        onClose={() => setSelectedId(null)}
        onRetry={onRetry}
        onRemove={onRemove}
      />
    </Animated.View>
  )
}

function Section({ label, children }: { label: string; children: ReactNode }) {
  const { colors } = useAppTheme()
  return (
    <View style={[styles.section, { backgroundColor: colors.card }]}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { ...StyleSheet.absoluteFill },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  back: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '600' },
  content: { padding: 16, gap: 12 },
  section: { borderRadius: 12, padding: 14, gap: 6 },
  label: { color: palette.muted, fontSize: 13, fontWeight: '600', textTransform: 'uppercase' },
  code: { fontFamily: fonts.mono, fontSize: 15 },
  text: { fontFamily: fonts.mono, fontSize: 13, lineHeight: 19 },
  muted: { color: palette.muted, fontSize: 13 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, paddingTop: 8 },
  footer: { paddingHorizontal: 16, paddingTop: 12, alignItems: 'center' },
  commit: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 48,
    minWidth: '60%',
    paddingHorizontal: 28,
    borderRadius: 24,
  },
  commitText: { fontSize: 16, fontWeight: '600', letterSpacing: 0.2 },
})
