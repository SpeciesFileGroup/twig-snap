import { Directory, File, Paths } from 'expo-file-system'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'

import { deleteFile } from '@/shared/device/files'
import { createId } from '@/shared/utils/id'

import { PHOTO_QUALITY, type PhotoQuality } from '../constants/photos'
import { extensionOf } from '../utils/photos'

// "Reduced" quality: enough to check a transcription against the label, small enough to keep thousands
const REDUCED_MAX_SIDE = 1600
const REDUCED_JPEG_QUALITY = 0.8

const photosDir = () => new Directory(Paths.document, 'photos')

export async function savePhotoCopy(
  sourceUri: string,
  width: number,
  height: number,
  quality: PhotoQuality = PHOTO_QUALITY.original,
): Promise<string> {
  const dir = photosDir()
  dir.create({ idempotent: true, intermediates: true })
  if (quality === PHOTO_QUALITY.original) {
    const target = new File(dir, `${createId()}.${extensionOf(sourceUri)}`)
    await new File(sourceUri).copy(target)
    return target.uri
  }

  const context = ImageManipulator.manipulate(sourceUri)
  if (Math.max(width, height) > REDUCED_MAX_SIDE) {
    context.resize(width >= height ? { width: REDUCED_MAX_SIDE } : { height: REDUCED_MAX_SIDE })
  }
  const image = await context.renderAsync()
  const saved = await image.saveAsync({ compress: REDUCED_JPEG_QUALITY, format: SaveFormat.JPEG })

  const file = new File(saved.uri)
  await file.move(dir)
  return file.uri
}

export const photoUri = (fileName: string) => new File(photosDir(), fileName).uri

export function deletePhoto(uri: string) {
  deleteFile(uri)
}

export function deleteAllPhotos() {
  try {
    const dir = photosDir()
    if (dir.exists) dir.delete()
  } catch (e) {
    console.warn('Could not delete photos', e)
  }
}
