import { File } from 'expo-file-system'

/** Deletes a file if it exists; a failure is only logged (a leftover file is harmless) */
export function deleteFile(uri: string) {
  try {
    const file = new File(uri)
    if (file.exists) file.delete()
  } catch (e) {
    console.warn('Could not delete file', uri, e)
  }
}
