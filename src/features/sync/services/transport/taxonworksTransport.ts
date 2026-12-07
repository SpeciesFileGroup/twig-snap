import { APP_CONFIG } from '@/config'
import type { Session } from '@/features/auth'
import type { CaptureRecord, RecordRemote } from '@/features/records'
import {
  HttpError,
  isInsecureUrl,
  NetworkError,
  TaskTokenRejectedError,
  TaskTokenClient,
  TaxonWorksClient,
} from '@/shared/api'
import { fileNameOf } from '@/shared/utils/fileName'

import { type CaptureFields, type CaptureResult, capturePhoto } from './capturePhoto'
import { SyncBlockedError, type SyncTransport } from '../../types'

type Config = {
  getServerUrl: () => string | null
  /** Settings → Home server: whether an http:// server may be contacted */
  getAllowHttp: () => boolean
  /** Current session, null when not connected or expired */
  getSession: () => Session | null
  endSession: () => void
  /** Persists upload progress after every photo */
  saveRemote: (recordId: string, remote: RecordRemote) => void
  /** The stored photo as an uploadable file */
  readPhoto: (uri: string) => Blob
  fetchImpl?: typeof fetch
}

const SCAN_QR = `Open ${APP_CONFIG.taskName} in TaxonWorks and scan its QR code (Settings → TaxonWorks session).`

/** Records are added to a composition, so a capture session always has one */
type CaptureSession = Session & { compositionId: number }

const sameTask = (remote: RecordRemote | undefined, s: CaptureSession): remote is RecordRemote =>
  !!remote &&
  remote.serverUrl === s.serverUrl &&
  remote.projectId === s.projectId &&
  remote.compositionId === s.compositionId

/**
 * Sends records to the Quick mobile material task of a TaxonWorks server, with the session opened
 * by scanning its QR code. One request per photo: the first creates the collection object (or
 * finds it by catalog number) with the identifier and the transcription; the others are appended
 * to it. Progress is saved per photo, and TaxonWorks recognizes an image it already has, so an
 * interrupted record can be sent again safely.
 */
export function createTaxonWorksTransport(config: Config): SyncTransport {
  function requireSecure(url: string) {
    if (!config.getAllowHttp() && isInsecureUrl(url))
      throw new SyncBlockedError(
        'insecure',
        `${url} uses unencrypted HTTP, which is off. Turn it on in Settings → Home server to sync.`,
      )
  }

  function requireSession(): CaptureSession {
    const serverUrl = config.getServerUrl()
    if (serverUrl) requireSecure(serverUrl)
    const session = config.getSession()
    if (!session) throw new SyncBlockedError('unauthenticated', `Not connected to TaxonWorks. ${SCAN_QR}`)
    // The connect screen only accepts Quick mobile material QR codes, which carry one
    if (session.compositionId == null) {
      config.endSession()
      throw new SyncBlockedError(
        'unauthenticated',
        `This session is not for ${APP_CONFIG.taskName}. ${SCAN_QR}`,
      )
    }
    if (session.serverUrl !== serverUrl) {
      config.endSession()
      throw new SyncBlockedError('unauthenticated', `The server changed. ${SCAN_QR}`)
    }
    requireSecure(session.endpointUrl)
    return { ...session, compositionId: session.compositionId }
  }

  async function capture(session: CaptureSession, fields: CaptureFields): Promise<CaptureResult> {
    const { endpointUrl, userId, projectId, compositionId } = session
    const client = new TaskTokenClient({
      endpointUrl,
      ids: { userId, projectId, compositionId },
      allowHttp: config.getAllowHttp(),
      fetchImpl: config.fetchImpl,
    })
    try {
      return await capturePhoto(client, session.token, fields)
    } catch (e) {
      throw toSyncError(e, config.endSession)
    }
  }

  return {
    async prepare() {
      const serverUrl = config.getServerUrl()
      if (!serverUrl)
        throw new SyncBlockedError('no-server', 'Set your TaxonWorks server in Settings to sync.')
      requireSession()

      const client = new TaxonWorksClient({
        serverUrl,
        allowHttp: config.getAllowHttp(),
        fetchImpl: config.fetchImpl,
      })
      const pong = await client.ping().catch((e: unknown) => {
        throw e instanceof NetworkError ? e : new NetworkError(`${serverUrl} is not reachable`)
      })
      if (!pong)
        throw new SyncBlockedError('no-server', `${serverUrl} does not look like a TaxonWorks server.`)
    },

    async upload(record: CaptureRecord) {
      const session = requireSession()
      if (!record.photos.length) throw new Error('A record needs at least one photo to be synced.')

      let remote: RecordRemote = sameTask(record.remote, session)
        ? record.remote
        : {
            serverUrl: session.serverUrl,
            projectId: session.projectId,
            compositionId: session.compositionId,
            photos: {},
            ignored: [],
          }

      for (const photo of record.photos) {
        // Tracked by file name, which stays the same when the app is updated
        const key = fileNameOf(photo)
        if (remote.photos[key]) continue

        const coId = remote.collectionObjectId
        const result = await capture(session, {
          image: config.readPhoto(photo),
          imageName: key,
          // Identifier and text go with the first photo only: appending never updates the object
          ...(coId != null
            ? { collectionObjectId: coId }
            : {
                catalogNumber: record.identifier || undefined,
                text: record.transcription.trim() || undefined,
              }),
        })

        remote = {
          ...remote,
          collectionObjectId: result.collectionObjectId,
          photos: { ...remote.photos, [key]: { imageId: result.imageId, depictionId: result.depictionId } },
          ignored: [...new Set([...remote.ignored, ...result.ignored])],
        }
        config.saveRemote(record.id, remote)
      }
    },
  }
}

/** Errors that concern the session or the task stop the whole pass; the rest fail one record */
function toSyncError(e: unknown, endSession: () => void): unknown {
  if (e instanceof TaskTokenRejectedError) {
    endSession()
    return new SyncBlockedError(
      'unauthenticated',
      e.status === 429
        ? `TaxonWorks ended the session after too many requests. ${SCAN_QR}`
        : `The TaxonWorks session ended. ${SCAN_QR}`,
    )
  }
  if (e instanceof HttpError) {
    if (e.status === 404)
      return new SyncBlockedError('unsupported', 'This server does not accept uploads from the mobile app.')
    if (e.status === 422 && /namespace/i.test(e.message))
      return new SyncBlockedError(
        'misconfigured',
        `TaxonWorks: ${e.message}. Choose a namespace in the Quick mobile material task, then scan a new QR code.`,
      )
    return new Error(`TaxonWorks (${e.status}): ${e.message}`)
  }
  return e
}
