import { TaskTokenClient } from '@/shared/api'

import { capturePhoto } from '../services/transport/capturePhoto'

const URL = 'https://tw.example/tasks/collection_objects/quick_mobile_material/capture'
const ids = { userId: 1, projectId: 2, compositionId: 3 }

const json = (body: unknown, status = 200) =>
  Promise.resolve(
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }),
  )

/** Field values of a FormData body (React Native's FormData or the standard one) */
function formFields(body: unknown): Record<string, unknown> {
  const form = body as { getParts?: () => { fieldName: string; string?: string }[] } & FormData
  if (form.getParts) return Object.fromEntries(form.getParts().map((p) => [p.fieldName, p.string ?? p]))
  return Object.fromEntries((form as FormData).entries())
}

const client = (fetchImpl: jest.Mock) =>
  new TaskTokenClient({ endpointUrl: URL, ids, fetchImpl: fetchImpl as never })

describe('capturePhoto', () => {
  it('uploads one photo with the ids, identifier and text', async () => {
    const fetchImpl = jest.fn((_url: string, _init?: RequestInit) =>
      json({
        result: 'created',
        collection_object_id: 10,
        image_id: 20,
        depiction_id: 30,
        composition_item_id: 40,
        ignored: [],
      }),
    )
    const result = await capturePhoto(client(fetchImpl), 'active', {
      image: new Blob(['jpeg']),
      imageName: 'a.jpg',
      catalogNumber: 'CO-1',
      text: 'Label',
    })
    expect(result).toEqual({
      result: 'created',
      collectionObjectId: 10,
      imageId: 20,
      depictionId: 30,
      ignored: [],
    })

    const init = fetchImpl.mock.calls[0]![1]!
    expect(new Headers(init.headers).get('X-Task-Token')).toBe('active')
    const fields = formFields(init.body)
    expect(fields).toMatchObject({
      user_id: '1',
      project_id: '2',
      composition_id: '3',
      catalog_number: 'CO-1',
      text: 'Label',
    })
    expect(fields).toHaveProperty('image')
    expect(fields).not.toHaveProperty('collection_object_id')
  })

  it('appends to an existing collection object', async () => {
    const fetchImpl = jest.fn((_url: string, _init?: RequestInit) =>
      json({
        result: 'appended',
        collection_object_id: 10,
        image_id: 21,
        depiction_id: 31,
        ignored: ['text'],
      }),
    )
    const result = await capturePhoto(client(fetchImpl), 'active', {
      image: new Blob(['jpeg']),
      imageName: 'b.jpg',
      collectionObjectId: 10,
    })
    expect(result.ignored).toEqual(['text'])
    expect(formFields(fetchImpl.mock.calls[0]![1]!.body)).toMatchObject({ collection_object_id: '10' })
  })
})
