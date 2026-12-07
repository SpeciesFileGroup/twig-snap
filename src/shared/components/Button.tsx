import { Pressable, StyleSheet, Text } from 'react-native'

import { useAppTheme } from '@/shared/hooks'
import { palette } from '@/shared/theme'

export type ButtonTone = 'primary' | 'danger'

type ButtonProps = {
  title: string
  onPress: () => void
  disabled?: boolean
  tone?: ButtonTone
  accessibilityHint?: string
}

export function Button({ title, onPress, disabled, tone = 'primary', accessibilityHint }: ButtonProps) {
  const { colors } = useAppTheme()
  const fill = tone === 'danger' ? palette.danger : colors.primary
  const ink = tone === 'danger' ? '#fff' : colors.onPrimary
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled }}
      hitSlop={6}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: fill },
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.text, { color: ink }]}>{title}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  button: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 18, alignSelf: 'center' },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.7 },
  text: { fontSize: 15, fontWeight: '600' },
})
