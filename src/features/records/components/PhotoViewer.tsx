import { Image } from 'expo-image'
import { useState } from 'react'
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { BottomSheet, Icon, type SheetAction, ZoomableImage } from '@/shared/components'

type Props = {
  photos: string[]
  index: number | null
  onIndexChange: (index: number) => void
  onClose: () => void
  onRemove: (uri: string) => void
  onReadText?: (uri: string) => void
  readingText?: boolean
}

/** Full-screen photo with pinch/double-tap zoom, swipe or thumbnails to switch photos, and photo options */
export function PhotoViewer({
  photos,
  index,
  onIndexChange,
  onClose,
  onRemove,
  onReadText,
  readingText,
}: Props) {
  const insets = useSafeAreaInsets()
  const photo = index === null ? undefined : photos[index]

  const [optionsOpen, setOptionsOpen] = useState(false)

  const swipe = (direction: 1 | -1) => {
    const next = (index ?? 0) + direction
    if (next >= 0 && next < photos.length) onIndexChange(next)
  }

  const confirmRemove = (uri: string) =>
    Alert.alert('Remove photo?', 'The photo is deleted from this record.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          if (photos.length === 1) onClose()
          onRemove(uri)
        },
      },
    ])

  const options: SheetAction[] = photo
    ? [
        ...(onReadText
          ? [
              {
                label: 'Read text from this photo',
                icon: 'text' as const,
                onPress: () => onReadText(photo),
              },
            ]
          : []),
        { label: 'Remove photo', icon: 'delete', destructive: true, onPress: () => confirmRemove(photo) },
      ]
    : []

  return (
    <Modal
      visible={!!photo}
      animationType="fade"
      presentationStyle="fullScreen"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <GestureHandlerRootView style={styles.root}>
        {photo && (
          <ZoomableImage
            key={photo}
            uri={photo}
            style={styles.fill}
            accessibilityLabel="Photo"
            onSwipe={swipe}
          />
        )}

        <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
          <RoundButton icon="close" label="Close" onPress={onClose} />
          {photos.length > 1 && index !== null && (
            <Text style={styles.counter}>{`${index + 1} of ${photos.length}`}</Text>
          )}
          {readingText ? (
            <View style={styles.round}>
              <ActivityIndicator color="#fff" accessibilityLabel="Reading text" />
            </View>
          ) : (
            <RoundButton icon="more" label="Photo options" onPress={() => setOptionsOpen(true)} />
          )}
        </View>

        {photos.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={[styles.strip, { bottom: insets.bottom + 12 }]}
            contentContainerStyle={styles.stripContent}
          >
            {photos.map((p, i) => (
              <Pressable
                key={p}
                onPress={() => onIndexChange(i)}
                accessibilityRole="imagebutton"
                accessibilityLabel={`Photo ${i + 1} of ${photos.length}`}
                style={[styles.thumbFrame, i === index && styles.thumbSelected]}
              >
                <Image source={{ uri: p }} style={styles.thumb} contentFit="cover" />
              </Pressable>
            ))}
          </ScrollView>
        )}

        <BottomSheet visible={optionsOpen} onClose={() => setOptionsOpen(false)} actions={options} />
      </GestureHandlerRootView>
    </Modal>
  )
}

function RoundButton({
  icon,
  label,
  onPress,
}: {
  icon: 'close' | 'more'
  label: string
  onPress: () => void
}) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.round, { opacity: pressed ? 0.6 : 1 }]}
    >
      <Icon name={icon} size={20} color="#fff" />
    </Pressable>
  )
}

const THUMB = 52

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  fill: { flex: 1 },
  top: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  counter: { color: '#fff', fontSize: 14, fontWeight: '600' },
  round: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  strip: { position: 'absolute', left: 0, right: 0, flexGrow: 0 },
  stripContent: { gap: 8, paddingHorizontal: 16 },
  thumbFrame: { borderRadius: 8, borderWidth: 2, borderColor: 'transparent', opacity: 0.6 },
  thumbSelected: { borderColor: '#fff', opacity: 1 },
  thumb: { width: THUMB, height: THUMB, borderRadius: 6 },
})
