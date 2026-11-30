import { Image } from 'expo-image'
import { Pressable, StyleSheet, View } from 'react-native'

import { ThumbBadge } from './DraftThumb'
import type { DraftPhoto } from '../hooks/useCaptureDraft'

type Props = {
  photos: readonly DraftPhoto[]
  onPress: () => void
}

const SIZE = 48

/**
 * The latest photo of the draft, stacked over the previous ones (like a camera's last-shot preview).
 * Tapping it lists all the photos. The badge summarizes them: still analyzing, or one failed.
 */
export function DraftStack({ photos, onPress }: Props) {
  const latest = photos.at(-1)
  if (!latest) return <View style={styles.placeholder} />

  const badge = photos.some((p) => p.status === 'analyzing')
    ? 'spinner'
    : photos.some((p) => p.status === 'failed')
      ? 'warning'
      : null

  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={`${photos.length} ${photos.length === 1 ? 'photo' : 'photos'}`}
      accessibilityHint="Shows the photos and what was read from them"
      style={({ pressed }) => [styles.stack, pressed && { opacity: 0.7 }]}
    >
      {photos.length > 1 && <View style={[styles.card, styles.behind]} />}
      <Image source={{ uri: latest.uri }} style={styles.card} contentFit="cover" />
      {badge && <ThumbBadge badge={badge} />}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  placeholder: { width: SIZE, height: SIZE },
  stack: { width: SIZE, height: SIZE },
  card: {
    position: 'absolute',
    width: SIZE,
    height: SIZE,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.95)',
  },
  behind: {
    backgroundColor: 'rgba(60,60,60,0.9)',
    transform: [{ rotate: '-8deg' }, { translateX: -4 }],
  },
})
