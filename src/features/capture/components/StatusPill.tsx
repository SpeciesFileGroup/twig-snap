import { useEffect, useRef } from 'react'
import { StyleSheet, Text } from 'react-native'
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated'

import { Icon, type IconName } from '@/shared/components'
import { notify } from '@/shared/device/haptics'
import { palette } from '@/shared/theme'

type Props = {
  text: string
  icon?: IconName
  tone?: 'normal' | 'warning'
  highlightKey?: string
}

const BASE = 'rgba(0,0,0,0.55)'

export function StatusPill({ text, icon, tone = 'normal', highlightKey }: Props) {
  const scale = useSharedValue(1)
  const glow = useSharedValue(0)
  const last = useRef<string | undefined>(undefined)

  useEffect(() => {
    const previous = last.current
    last.current = highlightKey
    if (!highlightKey || highlightKey === previous) return
    scale.set(withSequence(withTiming(1.15, { duration: 140 }), withSpring(1, { damping: 9 })))
    glow.set(
      withSequence(withTiming(1, { duration: 120 }), withDelay(1000, withTiming(0, { duration: 900 }))),
    )
    notify('success')
  }, [highlightKey, scale, glow])

  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
    backgroundColor: interpolateColor(glow.get(), [0, 1], [BASE, palette.success]),
  }))

  return (
    <Animated.View style={[styles.pill, animated]} accessibilityLiveRegion="polite">
      {icon && <Icon name={icon} size={15} color="#fff" />}
      <Text style={[styles.text, tone === 'warning' && styles.warning]} numberOfLines={1}>
        {text}
      </Text>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '100%',
    paddingHorizontal: 12,
    height: 32,
    borderRadius: 16,
    backgroundColor: BASE,
  },
  text: { color: '#fff', fontSize: 13, fontWeight: '600', flexShrink: 1 },
  warning: { color: '#ffd60a' },
})
