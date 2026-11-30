import { create } from 'zustand'

import type { SyncPhase, SyncReport } from './types'

type SyncState = {
  phase: SyncPhase
  message?: string
  lastRunAt?: number
  lastReport?: SyncReport
}

export const useSyncStatus = create<SyncState>(() => ({ phase: 'idle' }))

export const setSyncing = () => useSyncStatus.setState({ phase: 'syncing', message: undefined })

export const setSyncReport = (report: SyncReport) =>
  useSyncStatus.setState({
    phase: report.phase,
    message: report.message,
    lastReport: report,
    lastRunAt: Date.now(),
  })
