import { useEffect, useRef, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated'

import { Icon, type IconName } from '@/shared/components'
import { Rotatable } from '@/shared/device/camera'
import { tap } from '@/shared/device/haptics'

export type CameraTool = {
  key: string
  icon: IconName
  text?: string
  label: string
  active: boolean
  hint?: string
  onPress: () => void
  isSwitch?: boolean
  disabled?: boolean
}

type Props = { tools: CameraTool[] }

const HINT_MS = 1200

export function CameraToolRail({ tools }: Props) {
  const [hint, setHint] = useState<{ key: string; text: string; id: number } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  const pending = useRef<string | null>(null)

  useEffect(() => {
    const key = pending.current
    if (!key) return
    pending.current = null
    const tool = tools.find((t) => t.key === key)
    if (!tool?.hint) return
    setHint({ key, text: tool.hint, id: Date.now() })
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setHint(null), HINT_MS)
  }, [tools])

  return (
    <View style={styles.rail} pointerEvents="box-none">
      {tools.map((tool) => (
        <View key={tool.key} style={styles.row} pointerEvents="box-none">
          {hint?.key === tool.key && (
            <Animated.View
              key={hint.id}
              entering={FadeIn.duration(120)}
              exiting={FadeOut.duration(200)}
              style={styles.hint}
              pointerEvents="none"
            >
              <Text style={styles.hintText}>{hint.text}</Text>
            </Animated.View>
          )}
          <Pressable
            onPress={() => {
              tap()
              pending.current = tool.key
              tool.onPress()
            }}
            disabled={tool.disabled}
            hitSlop={6}
            accessibilityRole={tool.isSwitch ? 'switch' : 'button'}
            accessibilityLabel={tool.label}
            accessibilityState={{ disabled: tool.disabled, checked: tool.isSwitch ? tool.active : undefined }}
            accessibilityValue={tool.isSwitch || !tool.hint ? undefined : { text: tool.hint }}
            style={({ pressed }) => [
              styles.button,
              tool.active && styles.active,
              tool.disabled && styles.disabled,
              pressed && { opacity: 0.6 },
            ]}
          >
            <Rotatable>
              {tool.text ? (
                <Text style={[styles.glyph, { color: tool.active ? '#000' : '#fff' }]}>{tool.text}</Text>
              ) : (
                <Icon name={tool.icon} size={22} color={tool.active ? '#000' : '#fff'} />
              )}
            </Rotatable>
          </Pressable>
        </View>
      ))}
    </View>
  )
}

const SIZE = 48

const styles = StyleSheet.create({
  rail: { gap: 14, alignItems: 'flex-end' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  button: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  active: { backgroundColor: '#fff' },
  disabled: { opacity: 0.4 },
  hint: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  glyph: { fontSize: 13, fontWeight: '700' },
  hintText: { color: '#fff', fontSize: 13, fontWeight: '600' },
})
