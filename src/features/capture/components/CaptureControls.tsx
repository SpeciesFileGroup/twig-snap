import { Pressable, StyleSheet, Text, View } from 'react-native'

import { Icon } from '@/shared/components'
import { Rotatable, RoundButton, roundButtonStyles } from '@/shared/device/camera'
import { tap } from '@/shared/device/haptics'

import { DraftStack } from './DraftStack'
import type { DraftPhoto } from '../hooks/useCaptureDraft'

const SHUTTER = 66

type Props = {
  photos: readonly DraftPhoto[]
  adding: boolean
  cameraReady: boolean
  shooting: boolean
  limitReached: boolean
  onGallery: () => void
  onShutter: () => void
  onReview: () => void
  onHeightChange: (height: number) => void
  bottomInset: number
}

export function CaptureControls({
  photos,
  adding,
  cameraReady,
  shooting,
  limitReached,
  onGallery,
  onShutter,
  onReview,
  onHeightChange,
  bottomInset,
}: Props) {
  const count = photos.length
  return (
    <View
      style={[styles.bottom, { paddingBottom: bottomInset + 16 }]}
      onLayout={(e) => onHeightChange(e.nativeEvent.layout.height)}
      pointerEvents="box-none"
    >
      <View style={[styles.side, styles.pair]}>
        <RoundButton icon="gallery" label="Add from gallery" onPress={onGallery} disabled={limitReached} />
        <Rotatable>
          <DraftStack photos={photos} onPress={onReview} />
        </Rotatable>
      </View>
      <Pressable
        onPress={onShutter}
        onPressIn={tap}
        disabled={!cameraReady || shooting || limitReached}
        accessibilityRole="button"
        accessibilityLabel="Take photo"
        style={({ pressed }) => [
          styles.shutter,
          (!cameraReady || limitReached) && roundButtonStyles.disabled,
          { transform: [{ scale: pressed || shooting ? 0.92 : 1 }] },
        ]}
      >
        <View style={styles.shutterInner} />
      </Pressable>

      <View style={[styles.side, styles.pair]}>
        <View style={styles.slot} />
        <Pressable
          onPress={onReview}
          disabled={!count}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Review ${count} ${count === 1 ? 'photo' : 'photos'}`}
          accessibilityHint={adding ? 'Then add them to the record' : 'Then create the record'}
          accessibilityState={{ disabled: !count }}
          style={({ pressed }) => [
            roundButtonStyles.round,
            count > 0 && roundButtonStyles.active,
            !count && roundButtonStyles.disabled,
            pressed && { opacity: 0.7 },
          ]}
        >
          <Rotatable>
            <Icon name="next" size={26} color={count ? '#000' : '#fff'} />
          </Rotatable>
          {count > 0 && (
            <View style={styles.count} pointerEvents="none">
              <Text style={styles.countText}>{count}</Text>
            </View>
          )}
        </Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  bottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  side: { flex: 1, alignItems: 'center' },

  pair: { flexDirection: 'row', justifyContent: 'space-evenly' },

  slot: { width: 48, height: 48 },
  shutter: {
    width: SHUTTER,
    height: SHUTTER,
    borderRadius: SHUTTER / 2,
    borderWidth: 4,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: {
    width: SHUTTER - 16,
    height: SHUTTER - 16,
    borderRadius: (SHUTTER - 16) / 2,
    backgroundColor: '#fff',
  },

  count: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000',
    borderWidth: 1.5,
    borderColor: '#fff',
  },
  countText: { color: '#fff', fontSize: 11, fontWeight: '700' },
})
