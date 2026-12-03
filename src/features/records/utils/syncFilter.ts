import { SYNC_FILTER_STATUSES, SYNC_FILTERS, type SyncFilter } from '../constants/syncFilters'
import type { CaptureRecord } from '../types'

export const matchesSyncFilter = (record: Pick<CaptureRecord, 'sync'>, filter: SyncFilter) =>
  SYNC_FILTER_STATUSES[filter]?.includes(record.sync.status) ?? true

export const countBySyncFilter = (records: readonly Pick<CaptureRecord, 'sync'>[]) =>
  Object.fromEntries(
    SYNC_FILTERS.map((filter) => [filter, records.filter((r) => matchesSyncFilter(r, filter)).length]),
  ) as Record<SyncFilter, number>
