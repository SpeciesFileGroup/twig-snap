import type { CaptureRecord } from '@/features/records'

export interface SyncTransport {
  prepare(): Promise<void>
  upload(record: CaptureRecord): Promise<void>
}

export type SyncBlockReason = 'no-server' | 'insecure' | 'unauthenticated' | 'unsupported' | 'misconfigured'

export class SyncBlockedError extends Error {
  readonly name = 'SyncBlockedError'
  constructor(
    readonly reason: SyncBlockReason,
    message: string,
  ) {
    super(message)
  }
}

export type SyncPhase = 'idle' | 'syncing' | 'offline' | 'blocked' | 'error'

export type SyncReport = {
  phase: Exclude<SyncPhase, 'syncing'>
  synced: number
  failed: number
  message?: string
  reason?: SyncBlockReason
}
