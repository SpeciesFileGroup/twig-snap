import { Image } from 'expo-image'
import { useState } from 'react'
import { type LayoutChangeEvent, StyleSheet, View, type ViewStyle } from 'react-native'
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler'
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'

const MAX_SCALE = 6
const DOUBLE_TAP_SCALE = 2.5
const TAP_SLOP = 30
const SWIPE_DISTANCE = 0.25
const SWIPE_VELOCITY = 800

type Props = {
  uri: string
  style?: ViewStyle
  accessibilityLabel?: string
  onSwipe?: (direction: 1 | -1) => void
}

/**
 * Image that can be pinch-zoomed towards the fingers, double-tapped to zoom in/out where tapped,
 * and dragged while zoomed; with `onSwipe`, swiping it sideways while not zoomed asks for the next
 * or previous image. Remount it (e.g. `key={uri}`) to reset the zoom when the image changes.
 *
 * Positions are relative to the frame's center: a point `p` of the image is shown at
 * `p * scale + (x, y)`.
 */
export function ZoomableImage({ uri, style, accessibilityLabel, onSwipe }: Props) {
  const [size, setSize] = useState({ width: 0, height: 0 })
  const width = useSharedValue(0)
  const height = useSharedValue(0)

  const scale = useSharedValue(1)
  const savedScale = useSharedValue(1)
  const x = useSharedValue(0)
  const y = useSharedValue(0)
  const pinching = useSharedValue(false)
  const anchorX = useSharedValue(0)
  const anchorY = useSharedValue(0)
  const pinchBase = useSharedValue(1)
  const pinchPointers = useSharedValue(0)
  const panPointers = useSharedValue(0)
  const swiping = useSharedValue(false)

  const onLayout = (e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout
    setSize({ width: w, height: h })
    width.set(w)
    height.set(h)
  }

  const clamp = (value: number, extent: number, s: number) => {
    'worklet'
    const max = Math.max(0, (extent * (s - 1)) / 2)
    return Math.min(max, Math.max(-max, value))
  }

  const reset = () => {
    'worklet'
    scale.set(withTiming(1))
    savedScale.set(1)
    x.set(withTiming(0))
    y.set(withTiming(0))
  }

  const anchorPinch = (focalX: number, focalY: number, pinchScale: number) => {
    'worklet'
    const s = scale.get()
    anchorX.set((focalX - width.get() / 2 - x.get()) / s)
    anchorY.set((focalY - height.get() / 2 - y.get()) / s)
    pinchBase.set(s / pinchScale)
  }

  const pinch = usePinchGesture({
    onActivate: (e) => {
      'worklet'
      pinching.set(true)
      swiping.set(false)
      pinchPointers.set(e.numberOfPointers)
      anchorPinch(e.focalX, e.focalY, e.scale)
    },
    onUpdate: (e) => {
      'worklet'
      const fingers = e.numberOfPointers
      const before = pinchPointers.get()
      pinchPointers.set(fingers)

      if (fingers < 2) return
      if (before < 2) {
        anchorPinch(e.focalX, e.focalY, e.scale)
        return
      }

      const next = Math.min(MAX_SCALE, Math.max(0.8, pinchBase.get() * e.scale))

      scale.set(next)

      const focalX = e.focalX - width.get() / 2
      const focalY = e.focalY - height.get() / 2

      x.set(clamp(focalX - anchorX.get() * next, width.get(), next))
      y.set(clamp(focalY - anchorY.get() * next, height.get(), next))
    },
    onDeactivate: () => {
      'worklet'
      pinching.set(false)
      if (scale.get() <= 1) {
        reset()
        return
      }
      savedScale.set(scale.get())
    },
  })

  const pan = usePanGesture({
    minPointers: 1,
    onActivate: (e) => {
      'worklet'
      panPointers.set(e.numberOfPointers)
      swiping.set(!!onSwipe && savedScale.get() <= 1 && !pinching.get())
    },
    onUpdate: (e) => {
      'worklet'
      const fingersChanged = e.numberOfPointers !== panPointers.get()
      panPointers.set(e.numberOfPointers)

      if (pinching.get() || fingersChanged) return
      if (swiping.get()) {
        x.set(e.translationX)
        return
      }

      x.set(clamp(x.get() + e.changeX, width.get(), scale.get()))
      y.set(clamp(y.get() + e.changeY, height.get(), scale.get()))
    },
    onDeactivate: (e) => {
      'worklet'
      if (!swiping.get()) return
      swiping.set(false)
      const sideways = Math.abs(e.translationX) > Math.abs(e.translationY)
      const far = Math.abs(e.translationX) > width.get() * SWIPE_DISTANCE
      const fast = Math.abs(e.velocityX) > SWIPE_VELOCITY

      if (onSwipe && !e.canceled && sideways && (far || fast)) {
        scheduleOnRN(onSwipe, e.translationX < 0 ? 1 : -1)
      }

      x.set(withTiming(0))
    },
  })

  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    maxDistance: TAP_SLOP,
    onDeactivate: (e) => {
      'worklet'
      if (e.canceled) return
      if (savedScale.get() > 1) {
        reset()
        return
      }

      const s = DOUBLE_TAP_SCALE
      const tapX = e.x - width.get() / 2
      const tapY = e.y - height.get() / 2
      scale.set(withTiming(s))
      savedScale.set(s)
      x.set(withTiming(clamp(tapX * (1 - s), width.get(), s)))
      y.set(withTiming(clamp(tapY * (1 - s), height.get(), s)))
    },
  })

  const gesture = useSimultaneousGestures(doubleTap, pinch, pan)

  const animated = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: scale.get() }],
  }))

  return (
    <GestureDetector gesture={gesture}>
      <View style={[styles.frame, style]} onLayout={onLayout}>
        <Animated.View style={[size, animated]}>
          <Image
            source={{ uri }}
            style={StyleSheet.absoluteFill}
            contentFit="contain"
            accessibilityLabel={accessibilityLabel}
          />
        </Animated.View>
      </View>
    </GestureDetector>
  )
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden' },
})
