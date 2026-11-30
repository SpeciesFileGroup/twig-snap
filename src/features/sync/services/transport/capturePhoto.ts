import type { TaskTokenClient } from '@/shared/api'

const CAPTURE_TIMEOUT_MS = 120_000

export type CaptureFields = {
  /** The photo file (an expo-file-system `File` on device) */
  image: Blob
  imageName: string
  /** Adds the image to this collection object instead of creating or matching one */
  collectionObjectId?: number
  catalogNumber?: string
  /** Label transcription (buffered collecting event) */
  text?: string
}

export type CaptureResult = {
  result: 'created' | 'matched' | 'appended' | 'duplicate'
  collectionObjectId: number
  imageId: number
  depictionId: number | null
  /** Sent params that TaxonWorks did not apply (it never updates existing records) */
  ignored: string[]
}

type CaptureBody = {
  result: CaptureResult['result']
  collection_object_id: number
  image_id: number
  depiction_id: number | null
  ignored?: string[]
}

/** Quick mobile material: uploads one photo, which creates, matches or appends to a collection object */
export async function capturePhoto(
  client: TaskTokenClient,
  token: string,
  fields: CaptureFields,
): Promise<CaptureResult> {
  const form = new FormData()
  if (fields.collectionObjectId != null)
    form.append('collection_object_id', String(fields.collectionObjectId))
  if (fields.catalogNumber) form.append('catalog_number', fields.catalogNumber)
  if (fields.text) form.append('text', fields.text)
  form.append('image', fields.image, fields.imageName)

  const body = await client.post<CaptureBody>(token, form, { timeoutMs: CAPTURE_TIMEOUT_MS })
  return {
    result: body.result,
    collectionObjectId: body.collection_object_id,
    imageId: body.image_id,
    depictionId: body.depiction_id ?? null,
    ignored: body.ignored ?? [],
  }
}
