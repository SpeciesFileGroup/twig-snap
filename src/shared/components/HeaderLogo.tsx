import { Image } from 'expo-image'
import { StyleSheet, View } from 'react-native'

import { useAppTheme } from '@/shared/hooks'

const WORDMARK = {
  light: require('@assets/images/logo/twigsnap.svg'),
  dark: require('@assets/images/logo/taxonworks-white.svg'),
}

const SYMBOL_SIZE = 24
const WORDMARK_HEIGHT = 18
const WORDMARK_ASPECT = 300 / 59

export function HeaderLogo() {
  const { dark } = useAppTheme()
  const mode = dark ? 'dark' : 'light'

  return (
    <View style={styles.row} accessible accessibilityRole="header" accessibilityLabel="TaxonWorks">
      <Image source={WORDMARK[mode]} style={styles.wordmark} contentFit="contain" />
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  wordmark: { height: WORDMARK_HEIGHT, width: WORDMARK_HEIGHT * WORDMARK_ASPECT },
})
