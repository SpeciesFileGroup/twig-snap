import type { CaptureRecord } from '@/features/records'
import { NetworkError } from '@/shared/api'

import { SyncBlockedError, type SyncReport, type SyncTransport } from '../types'

export type SyncEngineDeps = {
  transport: SyncTransport
  listPending: (maxAttempts: number) => CaptureRecord[]
  markSynced: (id: string) => void
  markFailed: (id: string, error: string) => void
  isOnline: () => Promise<boolean>
  /** Records that failed this many times are left alone until the user edits them */
  maxAttempts?: number
}

/**
 * Uploads pending records one by one, oldest first.
 * - Single flight: concurrent `run()` calls share the same pass.
 * - Offline / unreachable server: stops and leaves everything pending.
 * - Blocked (no server, signed out, unsupported server): stops with a message for the user.
 * - Any other error fails only that record (retried on later passes up to `maxAttempts`).
 */
export function createSyncEngine(deps: SyncEngineDeps) {
  const maxAttempts = deps.maxAttempts ?? 5
  let current: Promise<SyncReport> | null = null

  async function pass(): Promise<SyncReport> {
    const pending = deps.listPending(maxAttempts).sort((a, b) => a.createdAt - b.createdAt)
    if (!pending.length) return { phase: 'idle', synced: 0, failed: 0 }
    if (!(await deps.isOnline())) return { phase: 'offline', synced: 0, failed: 0 }

    let synced = 0
    let failed = 0
    let firstError: string | undefined
    try {
      await deps.transport.prepare()
      for (const record of pending) {
        try {
          await deps.transport.upload(record)
          deps.markSynced(record.id)
          synced++
        } catch (e) {
          if (e instanceof NetworkError || e instanceof SyncBlockedError) throw e
          const message = e instanceof Error ? e.message : String(e)
          deps.markFailed(record.id, message)
          firstError ??= message
          failed++
        }
      }
    } catch (e) {
      if (e instanceof NetworkError) return { phase: 'offline', synced, failed, message: e.message }
      if (e instanceof SyncBlockedError)
        return { phase: 'blocked', synced, failed, message: e.message, reason: e.reason }
      return { phase: 'error', synced, failed, message: e instanceof Error ? e.message : String(e) }
    }
    // The reason of a single failure is shown as is; several are listed on their records
    return failed
      ? { phase: 'error', synced, failed, ...(failed === 1 && { message: firstError }) }
      : { phase: 'idle', synced, failed }
  }

  return {
    run(): Promise<SyncReport> {
      current ??= pass().finally(() => {
        current = null
      })
      return current
    },
  }
}

export type SyncEngine = ReturnType<typeof createSyncEngine>
