import { SYNC_STATUS, type SyncStatus } from './syncStatus'

export const SYNC_FILTER = {
  all: 'all',
  synced: 'synced',
  unsynced: 'unsynced',
} as const

export type SyncFilter = (typeof SYNC_FILTER)[keyof typeof SYNC_FILTER]

export const SYNC_FILTERS: readonly SyncFilter[] = [SYNC_FILTER.all, SYNC_FILTER.synced, SYNC_FILTER.unsynced]

export const SYNC_FILTER_STATUSES: Record<SyncFilter, readonly SyncStatus[] | null> = {
  [SYNC_FILTER.all]: null,
  [SYNC_FILTER.synced]: [SYNC_STATUS.synced],
  [SYNC_FILTER.unsynced]: [SYNC_STATUS.pending, SYNC_STATUS.failed],
}

export const SYNC_FILTER_LABEL: Record<SyncFilter, string> = {
  [SYNC_FILTER.all]: 'All',
  [SYNC_FILTER.synced]: 'Synced',
  [SYNC_FILTER.unsynced]: 'Not synced',
}
