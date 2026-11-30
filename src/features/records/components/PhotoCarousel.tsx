import { Image } from 'expo-image'
import { useEffect, useRef } from 'react'
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native'

import { Icon } from '@/shared/components'
import { useAppTheme } from '@/shared/hooks'
import { palette } from '@/shared/theme'

import { MAX_PHOTOS_PER_RECORD } from '../constants/photos'

type Props = {
  photos: string[]
  index: number
  onIndexChange: (index: number) => void
  onOpen: (index: number) => void
  onAdd?: () => void
}

export function PhotoCarousel({ photos, index, onIndexChange, onOpen, onAdd }: Props) {
  const { colors } = useAppTheme()
  const { width, height: windowHeight } = useWindowDimensions()
  const height = Math.round(Math.min(width, windowHeight * 0.45))
  const list = useRef<FlatList<string>>(null)

  useEffect(() => {
    if (photos.length) list.current?.scrollToIndex({ index, animated: false })
  }, [index, photos.length])

  const canAdd = !!onAdd && photos.length < MAX_PHOTOS_PER_RECORD
  const addProps = {
    onPress: onAdd,
    accessibilityRole: 'button' as const,
    accessibilityLabel: 'Add photos',
  }

  if (!photos.length) {
    return (
      <View style={[styles.empty, { height: height * 0.6, backgroundColor: colors.background }]}>
        <Text style={styles.emptyText}>No photos</Text>
        {canAdd && (
          <Pressable
            {...addProps}
            style={({ pressed }) => [
              styles.emptyAdd,
              { borderColor: colors.border, opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <Icon name="add" size={20} color={colors.text} />
            <Text style={[styles.emptyAddText, { color: colors.text }]}>Add photo</Text>
          </Pressable>
        )}
      </View>
    )
  }

  return (
    <View style={{ height, backgroundColor: colors.background }}>
      <FlatList
        ref={list}
        data={photos}
        keyExtractor={(p) => p}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        initialScrollIndex={Math.min(index, photos.length - 1)}
        onMomentumScrollEnd={(e) => onIndexChange(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item, index: i }) => (
          <Pressable
            onPress={() => onOpen(i)}
            accessibilityRole="imagebutton"
            accessibilityLabel={`Photo ${i + 1} of ${photos.length}`}
            accessibilityHint="Opens the photo full screen"
          >
            <Image source={{ uri: item }} style={{ width, height }} contentFit="contain" />
          </Pressable>
        )}
      />
      {photos.length > 1 && (
        <View style={[styles.overlay, styles.counter]} pointerEvents="none">
          <Text style={styles.counterText}>
            {index + 1}/{photos.length}
          </Text>
        </View>
      )}
      {canAdd && (
        <Pressable
          {...addProps}
          hitSlop={8}
          accessibilityLabel="Add photo"
          style={({ pressed }) => [styles.overlay, styles.add, { opacity: pressed ? 0.7 : 1 }]}
        >
          <Icon name="add" size={22} color="#fff" />
        </Pressable>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', bottom: 12, backgroundColor: 'rgba(0,0,0,0.55)' },
  counter: { left: 12, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  counterText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  add: {
    right: 12,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: { alignItems: 'center', justifyContent: 'center', gap: 12 },
  emptyText: { color: palette.muted },
  emptyAdd: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  emptyAddText: { fontWeight: '600' },
})
