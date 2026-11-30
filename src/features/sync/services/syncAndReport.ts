import { router } from 'expo-router'
import { Alert } from 'react-native'

import { retryRecordSync } from '@/features/records'

import { syncNow } from './syncService'
import type { SyncReport } from '../types'

/** Runs a sync pass and explains anything that kept records from being sent */
export async function syncAndReport() {
  let report: SyncReport
  try {
    report = await syncNow()
  } catch (e) {
    Alert.alert('Sync failed', e instanceof Error ? e.message : 'Try again later.')
    return
  }
  if (report.phase === 'offline') {
    Alert.alert("You're offline", 'Connect to the internet to sync.')
  } else if (report.phase === 'blocked' && report.reason === 'unauthenticated') {
    Alert.alert('Connect to TaxonWorks', report.message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Scan QR code', onPress: () => router.push('/connect') },
    ])
  } else if (report.phase === 'blocked') {
    Alert.alert("Can't sync yet", report.message)
  } else if (report.phase === 'error' && report.failed > 1) {
    Alert.alert(`${report.failed} records could not be synced`, 'Open a record to see why.')
  } else if (report.phase === 'error') {
    Alert.alert(
      report.failed ? 'A record could not be synced' : 'Sync failed',
      report.message ?? 'Try again later.',
    )
  }
}

/** Retry of one failed record: it gets its attempts back, then a normal pass sends it */
export function retryRecord(id: string) {
  retryRecordSync(id)
  return syncAndReport()
}
