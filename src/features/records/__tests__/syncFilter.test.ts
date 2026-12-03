import { SYNC_FILTER } from '../constants/syncFilters'
import { SYNC_STATUS, SYNC_STATUSES, type SyncStatus } from '../constants/syncStatus'
import { countBySyncFilter, matchesSyncFilter } from '../utils/syncFilter'

const withStatus = (status: SyncStatus) => ({ sync: { status, attempts: 0 } })

describe('matchesSyncFilter', () => {
  it('shows every record under all', () => {
    for (const status of SYNC_STATUSES) {
      expect(matchesSyncFilter(withStatus(status), SYNC_FILTER.all)).toBe(true)
    }
  })

  it('shows only synced records under synced', () => {
    expect(matchesSyncFilter(withStatus(SYNC_STATUS.synced), SYNC_FILTER.synced)).toBe(true)
    expect(matchesSyncFilter(withStatus(SYNC_STATUS.pending), SYNC_FILTER.synced)).toBe(false)
    expect(matchesSyncFilter(withStatus(SYNC_STATUS.failed), SYNC_FILTER.synced)).toBe(false)
  })

  it('shows pending and failed records under not synced', () => {
    expect(matchesSyncFilter(withStatus(SYNC_STATUS.pending), SYNC_FILTER.unsynced)).toBe(true)
    expect(matchesSyncFilter(withStatus(SYNC_STATUS.failed), SYNC_FILTER.unsynced)).toBe(true)
    expect(matchesSyncFilter(withStatus(SYNC_STATUS.synced), SYNC_FILTER.unsynced)).toBe(false)
  })
})

describe('countBySyncFilter', () => {
  it('counts the records of each filter', () => {
    const records = [SYNC_STATUS.synced, SYNC_STATUS.synced, SYNC_STATUS.pending, SYNC_STATUS.failed].map(
      withStatus,
    )
    expect(countBySyncFilter(records)).toEqual({
      [SYNC_FILTER.all]: 4,
      [SYNC_FILTER.synced]: 2,
      [SYNC_FILTER.unsynced]: 2,
    })
  })

  it('counts zero for an empty list', () => {
    expect(countBySyncFilter([])).toEqual({
      [SYNC_FILTER.all]: 0,
      [SYNC_FILTER.synced]: 0,
      [SYNC_FILTER.unsynced]: 0,
    })
  })
})
