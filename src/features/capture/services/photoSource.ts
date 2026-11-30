import * as ImagePicker from 'expo-image-picker'

export type PickedPhoto = { uri: string; width: number; height: number }

/** One or more photos from the library, with their size. Empty when the user cancels. */
export async function pickPhotoAssets(limit = 50): Promise<PickedPhoto[]> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    selectionLimit: limit,
    quality: 1,
  })
  return result.canceled ? [] : result.assets.map(({ uri, width, height }) => ({ uri, width, height }))
}
