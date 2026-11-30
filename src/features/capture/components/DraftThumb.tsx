import { Image } from 'expo-image'
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native'

import { Icon, type IconName } from '@/shared/components'

import type { DraftPhoto } from '../hooks/useCaptureDraft'

type Props = {
  photo: DraftPhoto
  index: number
  size: number
  onPress: () => void
  onRemove: () => void
}

export function badgeFor(photo: DraftPhoto): IconName | 'spinner' | null {
  if (photo.status === 'analyzing') return 'spinner'
  if (photo.status === 'failed') return 'warning'
  if (photo.analysis?.barcodes.length) return 'codes'
  if (photo.analysis?.text?.trim()) return 'text'
  return null
}

export function DraftThumb({ photo, index, size, onPress, onRemove }: Props) {
  const badge = badgeFor(photo)
  return (
    <View style={{ width: size, height: size }}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`Photo ${index + 1}`}
        accessibilityHint="Shows what was read from this photo"
        style={({ pressed }) => pressed && { opacity: 0.7 }}
      >
        <Image
          source={{ uri: photo.uri }}
          style={[styles.thumb, { width: size, height: size }]}
          contentFit="cover"
        />
      </Pressable>
      {badge && <ThumbBadge badge={badge} />}
      <Pressable
        onPress={onRemove}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`Remove photo ${index + 1}`}
        style={({ pressed }) => [styles.remove, pressed && { opacity: 0.6 }]}
      >
        <Icon name="close" size={11} color="#fff" />
      </Pressable>
    </View>
  )
}

export function ThumbBadge({ badge }: { badge: IconName | 'spinner' }) {
  return (
    <View style={[styles.badge, badge === 'warning' && styles.badgeWarning]} pointerEvents="none">
      {badge === 'spinner' ? (
        <ActivityIndicator size="small" color="#fff" />
      ) : (
        <Icon name={badge} size={13} color="#fff" />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  thumb: { borderRadius: 10, borderWidth: 2, borderColor: 'rgba(255,255,255,0.9)' },
  badge: {
    position: 'absolute',
    left: 4,
    bottom: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  badgeWarning: { backgroundColor: 'rgba(214,69,69,0.9)' },
  remove: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(28,28,30,0.95)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
})
