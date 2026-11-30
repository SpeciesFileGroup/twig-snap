import { type LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Icon } from '@/shared/components'
import { tap } from '@/shared/device/haptics'
import { useAppTheme } from '@/shared/hooks'

type Props = {
  onAdd: () => void
  disabled?: boolean
  onHeightChange?: (height: number) => void
}

const SIZE = 60
const BOTTOM_GAP = 12

export function CaptureBar({ onAdd, disabled, onHeightChange }: Props) {
  const { colors } = useAppTheme()
  const insets = useSafeAreaInsets()
  const bottom = insets.bottom + BOTTOM_GAP

  const onLayout = (e: LayoutChangeEvent) => onHeightChange?.(e.nativeEvent.layout.height + bottom)

  return (
    <View style={[styles.wrapper, { bottom }]} pointerEvents="box-none">
      <Pressable
        onLayout={onLayout}
        onPress={onAdd}
        onPressIn={tap}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel="New collection object"
        accessibilityState={{ disabled }}
        style={({ pressed }) => [
          styles.button,
          { backgroundColor: colors.text },
          { opacity: disabled ? 0.4 : 1, transform: [{ scale: pressed ? 0.94 : 1 }] },
        ]}
      >
        <Icon name="add" size={28} color={colors.card} />
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  wrapper: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  button: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 6px 16px rgba(0, 0, 0, 0.22)',
  },
})
