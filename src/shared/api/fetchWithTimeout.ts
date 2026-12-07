import { messageOf } from '@/shared/utils/errors'

import { InsecureConnectionError, NetworkError } from './errors'

export const DEFAULT_TIMEOUT_MS = 15_000

/** Unencrypted address: the native builds allow cleartext, so the app itself gates it */
export const isInsecureUrl = (url: string) => /^http:\/\//i.test(url.trim())

const NETWORK_MESSAGES: [RegExp, string][] = [
  [
    /UnknownHost|ENOTFOUND|getaddrinfo|resolve host|hostname could not be found|server with the specified hostname/i,
    'Server not found. Check the address and your internet connection.',
  ],
  [
    /NoRouteToHost|Host unreachable|EHOSTUNREACH|ENETUNREACH|Network is unreachable/i,
    'Server unreachable. Check that you are on the right network.',
  ],
  [
    /ConnectException|ECONNREFUSED|Connection refused|Could not connect/i,
    'The server refused the connection. Check the address and port.',
  ],
  [/SSL|TLS|certificate|Handshake/i, 'Secure connection failed. The server certificate may be invalid.'],
  [/SocketTimeout|timed out|ETIMEDOUT/i, 'The server took too long to respond.'],
  [/offline|not connected to the internet/i, 'You appear to be offline.'],
]

const GENERIC_NETWORK_MESSAGE = 'Could not reach the server. Check the address and your connection.'

/**
 * Native fetch errors carry platform details, e.g. "fetch failed: java.net.NoRouteToHostException:
 * Host unreachable". Map them to a message a user can act on; the original stays as `cause`.
 */
export function friendlyNetworkMessage(raw: string, { timedOut = false } = {}): string {
  if (timedOut) return 'The server took too long to respond.'
  return NETWORK_MESSAGES.find(([pattern]) => pattern.test(raw))?.[1] ?? GENERIC_NETWORK_MESSAGE
}

export type FetchOptions = {
  timeoutMs?: number
  /** Allow http:// addresses (Settings → Home server). Off unless the caller passes it. */
  allowHttp?: boolean
}

export async function fetchWithTimeout(
  fetchImpl: typeof fetch,
  url: string,
  init: RequestInit,
  { timeoutMs = DEFAULT_TIMEOUT_MS, allowHttp = false }: FetchOptions = {},
): Promise<Response> {
  if (!allowHttp && isInsecureUrl(url))
    throw new InsecureConnectionError('Unencrypted HTTP is off. Turn it on in Settings → Home server.')
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetchImpl(url, { ...init, signal: controller.signal })
  } catch (e) {
    const message = friendlyNetworkMessage(messageOf(e, ''), { timedOut: controller.signal.aborted })
    throw new NetworkError(message, { cause: e })
  } finally {
    clearTimeout(timer)
  }
}
