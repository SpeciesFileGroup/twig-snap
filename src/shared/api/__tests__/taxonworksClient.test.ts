import { HttpError, InsecureConnectionError, NetworkError } from '../errors'
import { TaxonWorksClient } from '../taxonworksClient'

const json = (body: unknown, status = 200) =>
  Promise.resolve(
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }),
  )

describe('TaxonWorksClient', () => {
  it('pings /api/v1/ping and sends the token header', async () => {
    const fetchImpl = jest.fn((_url: string, _init?: RequestInit) => json({ pong: true }))
    const client = new TaxonWorksClient({
      serverUrl: 'https://tw.example',
      token: 'abc',
      fetchImpl: fetchImpl as never,
    })

    await expect(client.ping()).resolves.toBe(true)
    const [url, init] = fetchImpl.mock.calls[0]!
    expect(url).toBe('https://tw.example/api/v1/ping')
    expect(new Headers(init?.headers).get('Authorization')).toBe('Token token=abc')
  })

  it('maps HTTP errors and network failures', async () => {
    const http = new TaxonWorksClient({
      serverUrl: 'https://tw.example',
      fetchImpl: (() => json({}, 404)) as never,
    })
    await expect(http.ping()).rejects.toBeInstanceOf(HttpError)

    const offline = new TaxonWorksClient({
      serverUrl: 'https://tw.example',
      fetchImpl: (() => Promise.reject(new TypeError('Network request failed'))) as never,
    })
    await expect(offline.ping()).rejects.toBeInstanceOf(NetworkError)
  })

  it('turns native network errors into messages a user can act on', async () => {
    const fail = (message: string) =>
      new TaxonWorksClient({
        serverUrl: 'https://tw.example',
        fetchImpl: (() => Promise.reject(new Error(message))) as never,
      }).ping()

    await expect(fail('fetch failed: java.net.NoRouteToHostException: Host unreachable')).rejects.toThrow(
      /^Server unreachable\. Check that you are on the right network\.$/,
    )
    await expect(
      fail('java.io.IOException: java.net.ConnectException: Failed to connect to /10.0.0.5:3000'),
    ).rejects.toThrow(/^The server refused the connection/)
    await expect(fail('java.net.UnknownHostException: Unable to resolve host "tw.example"')).rejects.toThrow(
      /^Server not found/,
    )
    await expect(fail('java.net.SocketTimeoutException:')).rejects.toThrow(/took too long/)
    await expect(fail('Network request failed')).rejects.toThrow(/^Could not reach the server/)
    await expect(fail('fetch failed: java.net.NoRouteToHostException')).rejects.not.toThrow(/java/)
  })

  it('contacts an http:// server only with allowHttp', async () => {
    const fetchImpl = jest.fn(() => json({ pong: true }))
    const serverUrl = 'http://192.168.0.10:3000'

    const blocked = new TaxonWorksClient({ serverUrl, fetchImpl: fetchImpl as never })
    await expect(blocked.ping()).rejects.toBeInstanceOf(InsecureConnectionError)
    expect(fetchImpl).not.toHaveBeenCalled()

    const allowed = new TaxonWorksClient({ serverUrl, allowHttp: true, fetchImpl: fetchImpl as never })
    await expect(allowed.ping()).resolves.toBe(true)
  })
})
