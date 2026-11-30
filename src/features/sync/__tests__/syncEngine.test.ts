import type { CaptureRecord } from '@/features/records'
import { NetworkError } from '@/shared/api'

import { createSyncEngine, type SyncEngineDeps } from '../services/syncEngine'
import { SyncBlockedError, type SyncTransport } from '../types'

const record = (id: string, createdAt: number): CaptureRecord => ({
  id,
  identifier: id,
  format: 'QRCode',
  createdAt,
  photos: [`file:///photos/${id}.jpg`],
  transcription: '',
  sync: { status: 'pending', attempts: 0 },
})

function setup(transport: Partial<SyncTransport>, overrides: Partial<SyncEngineDeps> = {}) {
  const synced: string[] = []
  const failed: string[] = []
  const deps: SyncEngineDeps = {
    transport: { prepare: async () => {}, upload: async () => {}, ...transport },
    listPending: () => [record('b', 2), record('a', 1)],
    markSynced: (id) => synced.push(id),
    markFailed: (id) => failed.push(id),
    isOnline: async () => true,
    ...overrides,
  }
  return { engine: createSyncEngine(deps), synced, failed }
}

describe('createSyncEngine', () => {
  it('uploads pending records oldest first', async () => {
    const { engine, synced } = setup({})
    await expect(engine.run()).resolves.toEqual({ phase: 'idle', synced: 2, failed: 0 })
    expect(synced).toEqual(['a', 'b'])
  })

  it('does nothing when there is nothing pending', async () => {
    const upload = jest.fn()
    const { engine } = setup({ upload }, { listPending: () => [] })
    await expect(engine.run()).resolves.toMatchObject({ phase: 'idle', synced: 0 })
    expect(upload).not.toHaveBeenCalled()
  })

  it('stays offline without touching records', async () => {
    const upload = jest.fn()
    const { engine } = setup({ upload }, { isOnline: async () => false })
    await expect(engine.run()).resolves.toMatchObject({ phase: 'offline' })
    expect(upload).not.toHaveBeenCalled()
  })

  it('stops when blocked and reports why', async () => {
    const { engine, failed } = setup({
      upload: async () => {
        throw new SyncBlockedError('unsupported', 'Not supported')
      },
    })
    await expect(engine.run()).resolves.toEqual({
      phase: 'blocked',
      synced: 0,
      failed: 0,
      message: 'Not supported',
      reason: 'unsupported',
    })
    expect(failed).toEqual([])
  })

  it('treats a network error mid-pass as offline', async () => {
    const { engine, synced } = setup({
      upload: async (r) => {
        if (r.id === 'b') throw new NetworkError('timeout')
      },
    })
    await expect(engine.run()).resolves.toMatchObject({ phase: 'offline', synced: 1 })
    expect(synced).toEqual(['a'])
  })

  it('fails only the record that errors and continues', async () => {
    const { engine, synced, failed } = setup({
      upload: async (r) => {
        if (r.id === 'a') throw new Error('422 invalid')
      },
    })
    await expect(engine.run()).resolves.toEqual({
      phase: 'error',
      synced: 1,
      failed: 1,
      message: '422 invalid',
    })
    expect(failed).toEqual(['a'])
    expect(synced).toEqual(['b'])
  })

  it('shares one pass between concurrent runs', async () => {
    const upload = jest.fn(async () => {})
    const { engine } = setup({ upload })
    const [first, second] = await Promise.all([engine.run(), engine.run()])
    expect(first).toBe(second)
    expect(upload).toHaveBeenCalledTimes(2)
  })
})
