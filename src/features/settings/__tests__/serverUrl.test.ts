import { normalizeServerUrl, parseServerUrl } from '../utils/serverUrl'

describe('normalizeServerUrl', () => {
  it.each([
    ['sfg.taxonworks.org', 'https://sfg.taxonworks.org'],
    ['  https://sfg.taxonworks.org/  ', 'https://sfg.taxonworks.org'],
    ['http://192.168.0.10:3000', 'http://192.168.0.10:3000'],
    ['https://example.org/taxonworks/', 'https://example.org/taxonworks'],
  ])('%s → %s', (input, expected) => {
    expect(normalizeServerUrl(input)).toBe(expected)
  })

  it.each(['', '   ', 'ftp://example.org', 'https://'])('rejects %j', (input) => {
    expect(normalizeServerUrl(input)).toBeNull()
  })
})

describe('parseServerUrl', () => {
  it('accepts http:// only when HTTP is allowed', () => {
    expect(parseServerUrl('http://192.168.0.10:3000')).toEqual({ error: 'http-off' })
    expect(parseServerUrl('http://192.168.0.10:3000', { allowHttp: true })).toEqual({
      url: 'http://192.168.0.10:3000',
    })
  })

  it('adds https:// whatever the setting, and flags invalid addresses', () => {
    expect(parseServerUrl('sfg.taxonworks.org')).toEqual({ url: 'https://sfg.taxonworks.org' })
    expect(parseServerUrl('ftp://example.org', { allowHttp: true })).toEqual({ error: 'invalid' })
  })
})
