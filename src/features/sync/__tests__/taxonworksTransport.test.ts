import type { Session } from '@/features/auth'
import type { CaptureRecord, RecordRemote } from '@/features/records'

import { createTaxonWorksTransport } from '../services/transport/taxonworksTransport'
import { SyncBlockedError } from '../types'

const SERVER = 'https://tw.example'
const ENDPOINT = `${SERVER}/tasks/collection_objects/quick_mobile_material/capture`

const session: Session = {
  token: 'active',
  serverUrl: SERVER,
  endpointUrl: ENDPOINT,
  userId: 1,
  projectId: 2,
  compositionId: 3,
  expiresAt: Date.now() + 60_000,
}

const photo = (name: string) => `file:///docs/photos/${name}`

const record = (patch: Partial<CaptureRecord> = {}): CaptureRecord => ({
  id: 'r1',
  identifier: 'CO-1',
  format: 'QRCode',
  createdAt: 1,
  photos: [photo('a.jpg'), photo('b.jpg')],
  transcription: ' Label text ',
  sync: { status: 'pending', attempts: 0 },
  ...patch,
})

const json = (body: unknown, status = 200) =>
  Promise.resolve(
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }),
  )

function fields(init?: RequestInit): Record<string, unknown> {
  const form = init?.body as { getParts?: () => { fieldName: string; string?: string }[] } & FormData
  if (form.getParts) return Object.fromEntries(form.getParts().map((p) => [p.fieldName, p.string ?? p]))
  return Object.fromEntries(form.entries())
}

function setup(
  respond: (call: number, init?: RequestInit) => Promise<Response>,
  current: Session | null = session,
  { server = SERVER, allowHttp = false } = {},
) {
  const saved: RecordRemote[] = []
  const ended = jest.fn()
  let calls = 0
  const fetchImpl = jest.fn((url: string, init?: RequestInit) =>
    url.endsWith('/api/v1/ping') ? json({ pong: true }) : respond(calls++, init),
  )
  const transport = createTaxonWorksTransport({
    getServerUrl: () => server,
    getAllowHttp: () => allowHttp,
    getSession: () => current,
    endSession: ended,
    saveRemote: (_id, remote) => saved.push(remote),
    readPhoto: () => new Blob(['jpeg']),
    fetchImpl: fetchImpl as never,
  })
  const captures = () =>
    fetchImpl.mock.calls.filter(([url]) => url === ENDPOINT).map(([, init]) => fields(init))
  return { transport, saved, ended, captures, fetchImpl }
}

const created = (n: number) =>
  json({
    result: n ? 'appended' : 'created',
    collection_object_id: 10,
    image_id: 20 + n,
    depiction_id: 30 + n,
    ignored: [],
  })

describe('TaxonWorks transport', () => {
  it('is blocked until a QR code is scanned', async () => {
    const { transport } = setup(created, null)
    await expect(transport.prepare()).rejects.toMatchObject({ reason: 'unauthenticated' })
  })

  it('creates the collection object with the first photo and appends the rest', async () => {
    const { transport, saved, captures } = setup(created)
    await transport.prepare()
    await transport.upload(record())

    const [first, second] = captures()
    expect(first).toMatchObject({
      catalog_number: 'CO-1',
      text: 'Label text',
      user_id: '1',
      composition_id: '3',
    })
    expect(first).not.toHaveProperty('collection_object_id')
    expect(second).toMatchObject({ collection_object_id: '10' })
    expect(second).not.toHaveProperty('catalog_number')
    expect(second).not.toHaveProperty('text')

    expect(saved.at(-1)).toEqual({
      serverUrl: SERVER,
      projectId: 2,
      compositionId: 3,
      collectionObjectId: 10,
      photos: { 'a.jpg': { imageId: 20, depictionId: 30 }, 'b.jpg': { imageId: 21, depictionId: 31 } },
      ignored: [],
    })
  })

  it('sends a label-only record without catalog number', async () => {
    const { transport, captures } = setup(created)
    await transport.upload(record({ identifier: '', photos: [photo('a.jpg')] }))
    expect(captures()[0]).not.toHaveProperty('catalog_number')
  })

  it('resumes an interrupted record: only photos not sent yet', async () => {
    const remote: RecordRemote = {
      serverUrl: SERVER,
      projectId: 2,
      compositionId: 3,
      collectionObjectId: 10,
      photos: { 'a.jpg': { imageId: 20, depictionId: 30 } },
      ignored: [],
    }
    const { transport, captures } = setup(created)
    await transport.upload(record({ remote }))
    expect(captures()).toHaveLength(1)
    expect(captures()[0]).toMatchObject({ collection_object_id: '10' })
  })

  it('starts over when the record was sent to another task', async () => {
    const remote: RecordRemote = {
      serverUrl: SERVER,
      projectId: 2,
      compositionId: 99,
      collectionObjectId: 10,
      photos: { 'a.jpg': { imageId: 20, depictionId: 30 } },
      ignored: [],
    }
    const { transport, captures } = setup(created)
    await transport.upload(record({ remote }))
    expect(captures()).toHaveLength(2)
    expect(captures()[0]).toHaveProperty('catalog_number', 'CO-1')
  })

  it('ends the session when TaxonWorks refuses the token', async () => {
    const { transport, ended } = setup(() => json({ errors: ['task_token invalid'] }, 401))
    const error = await transport.upload(record()).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(SyncBlockedError)
    expect(error).toMatchObject({ reason: 'unauthenticated' })
    expect(ended).toHaveBeenCalled()
  })

  it('blocks the pass when the task has no namespace for catalog numbers', async () => {
    const { transport } = setup(() => json({ errors: ['catalog_number requires a namespace setting'] }, 422))
    await expect(transport.upload(record())).rejects.toMatchObject({ reason: 'misconfigured' })
  })

  it('fails only the record on other validation errors, keeping the progress', async () => {
    const { transport, saved } = setup((n) =>
      n === 0
        ? created(0)
        : json({ errors: ['catalog_number differs from that of the collection object'] }, 422),
    )
    const error = await transport.upload(record()).catch((e: unknown) => e)
    expect(error).not.toBeInstanceOf(SyncBlockedError)
    expect((error as Error).message).toBe(
      'TaxonWorks (422): catalog_number differs from that of the collection object',
    )
    expect(Object.keys(saved.at(-1)!.photos)).toEqual(['a.jpg'])
  })

  describe('with an http:// server', () => {
    const HTTP_SERVER = 'http://192.168.0.10:3000'
    const httpSession: Session = {
      ...session,
      serverUrl: HTTP_SERVER,
      endpointUrl: `${HTTP_SERVER}/tasks/collection_objects/quick_mobile_material/capture`,
    }

    it('is blocked, without any request, while HTTP is off', async () => {
      const { transport, fetchImpl } = setup(created, httpSession, { server: HTTP_SERVER })
      await expect(transport.prepare()).rejects.toMatchObject({ reason: 'insecure' })
      await expect(transport.upload(record())).rejects.toMatchObject({ reason: 'insecure' })
      expect(fetchImpl).not.toHaveBeenCalled()
    })

    it('syncs when HTTP is on', async () => {
      const { transport, saved } = setup(created, httpSession, { server: HTTP_SERVER, allowHttp: true })
      await transport.prepare()
      await transport.upload(record())
      expect(Object.keys(saved.at(-1)!.photos)).toEqual(['a.jpg', 'b.jpg'])
    })
  })
})
