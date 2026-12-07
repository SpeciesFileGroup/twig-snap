import { useTheme } from 'expo-router'

import { palette } from '@/shared/theme'

export function useAppTheme() {
  const { colors, dark } = useTheme()
  // onPrimary: text and icons drawn on a primary-colored fill
  return { dark, colors: { ...colors, ...palette, onPrimary: dark ? '#000' : '#fff' } }
}
