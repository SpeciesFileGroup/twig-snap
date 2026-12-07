import { File } from 'expo-file-system'
import * as Network from 'expo-network'

import { endSession, getSession } from '@/features/auth'
import { listPendingRecords, markRecordFailed, markRecordSynced, saveRecordRemote } from '@/features/records'
import { getSettings } from '@/features/settings'

import { setSyncing, setSyncReport } from '../store'
import { createSyncEngine } from './syncEngine'
import { createTaxonWorksTransport } from './transport/taxonworksTransport'

/** expo-file-system's File is a Blob that expo/fetch (the global fetch) uploads from disk */
function readPhoto(uri: string): Blob {
  const file = new File(uri)
  if (!file.exists) throw new Error('The photo file is missing on this device.')
  return file
}

/** App-wide sync engine wired to the real records, settings, session and network */
const engine = createSyncEngine({
  transport: createTaxonWorksTransport({
    getServerUrl: () => getSettings().serverUrl,
    getAllowHttp: () => getSettings().allowInsecureHttp,
    getSession: () => getSession(),
    endSession,
    saveRemote: saveRecordRemote,
    readPhoto,
  }),
  listPending: listPendingRecords,
  markSynced: (id) => markRecordSynced(id),
  markFailed: markRecordFailed,
  isOnline: async () => {
    const state = await Network.getNetworkStateAsync()
    return state.isConnected === true && state.isInternetReachable !== false
  },
})

export async function syncNow() {
  setSyncing()
  const report = await engine.run()
  setSyncReport(report)
  return report
}
