import { palette } from '@/shared/theme'

export const SYNC_STATUS = {
  pending: 'pending',
  synced: 'synced',
  failed: 'failed',
} as const

export type SyncStatus = (typeof SYNC_STATUS)[keyof typeof SYNC_STATUS]

export const SYNC_STATUSES: readonly SyncStatus[] = Object.values(SYNC_STATUS)

export const isSyncStatus = (value: string): value is SyncStatus =>
  (SYNC_STATUSES as readonly string[]).includes(value)

export const SYNC_LABEL: Record<SyncStatus, string> = {
  [SYNC_STATUS.pending]: 'Pending',
  [SYNC_STATUS.synced]: 'Synced',
  [SYNC_STATUS.failed]: 'Failed',
}

export const SYNC_COLOR: Record<SyncStatus, string> = {
  [SYNC_STATUS.pending]: palette.warning,
  [SYNC_STATUS.synced]: palette.success,
  [SYNC_STATUS.failed]: palette.danger,
}
