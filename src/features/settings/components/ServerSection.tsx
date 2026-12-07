import { useState } from 'react'
import { ActivityIndicator, StyleSheet, Text, TextInput, View } from 'react-native'

import { isInsecureUrl, TaxonWorksClient } from '@/shared/api'
import { ActionRow, Row, Section, SwitchRow } from '@/shared/components'
import { useAppTheme } from '@/shared/hooks'
import { fonts, palette } from '@/shared/theme'
import { messageOf } from '@/shared/utils/errors'

import { updateSettings, useSettings } from '../store'
import { parseServerUrl } from '../utils/serverUrl'

type ConnectionCheck =
  | { state: 'idle' }
  | { state: 'checking' }
  | { state: 'ok' }
  | { state: 'error'; label: string; message: string }

const HTTP_OFF = 'This is an http:// address. Turn on Allow unencrypted HTTP, or use https://.'
const FOOTER = 'TaxonWorks instance that records are synced to. Access tokens are never stored on the device.'
const HTTP_WARNING =
  'With HTTP on, records, photos and the session token sent to an http:// server are not encrypted. Use it only on networks you trust, such as an internal collections network.'

/** Home server: the TaxonWorks instance records are synced to. Only the URL is stored. */
export function ServerSection() {
  const { colors } = useAppTheme()
  const serverUrl = useSettings((s) => s.serverUrl)
  const allowHttp = useSettings((s) => s.allowInsecureHttp)
  const [draft, setDraft] = useState(serverUrl ?? '')
  const [check, setCheck] = useState<ConnectionCheck>({ state: 'idle' })

  const saveServerUrl = (): string | null => {
    if (!draft.trim()) {
      updateSettings({ serverUrl: null })
      setCheck({ state: 'idle' })
      return null
    }
    const parsed = parseServerUrl(draft, { allowHttp })
    if ('error' in parsed) {
      setCheck({
        state: 'error',
        label: 'Invalid address',
        message: parsed.error === 'http-off' ? HTTP_OFF : 'Not a valid http(s) address',
      })
      return null
    }
    const normalized = parsed.url
    setDraft(normalized)
    if (normalized !== serverUrl) updateSettings({ serverUrl: normalized })
    return normalized
  }

  const testConnection = async () => {
    const url = saveServerUrl()
    if (!url) return
    setCheck({ state: 'checking' })
    try {
      const ok = await new TaxonWorksClient({ serverUrl: url, allowHttp }).ping()
      setCheck(
        ok ? { state: 'ok' } : { state: 'error', label: 'Not reachable', message: 'Not a TaxonWorks server' },
      )
    } catch (e) {
      setCheck({
        state: 'error',
        label: 'Not reachable',
        message: messageOf(e, 'Could not reach the server.'),
      })
    }
  }

  const problem =
    check.state === 'error'
      ? check.message
      : check.state === 'idle' && !allowHttp && !!serverUrl && isInsecureUrl(serverUrl)
        ? HTTP_OFF
        : undefined

  return (
    <Section title="Home server" footer={allowHttp ? `${FOOTER}\n\n${HTTP_WARNING}` : FOOTER}>
      <Row>
        <TextInput
          value={draft}
          onChangeText={(text) => {
            setDraft(text)
            setCheck({ state: 'idle' })
          }}
          onEndEditing={saveServerUrl}
          placeholder="https://sfg.taxonworks.org"
          placeholderTextColor={palette.muted}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          returnKeyType="done"
          style={[styles.input, { color: colors.text }]}
          accessibilityLabel="Server address"
        />
      </Row>
      <SwitchRow
        label="Allow unencrypted HTTP"
        hint="For servers on internal networks without HTTPS"
        value={allowHttp}
        onChange={(value) => {
          updateSettings({ allowInsecureHttp: value })
          setCheck({ state: 'idle' })
        }}
      />
      <ActionRow
        label="Test connection"
        disabled={!draft.trim() || check.state === 'checking'}
        onPress={testConnection}
        hint={problem}
        hintTone="danger"
        detail={<ConnectionStatus check={check} />}
      />
    </Section>
  )
}

/** Status dot and label: gray until tested, then green or red. */
function ConnectionStatus({ check }: { check: ConnectionCheck }) {
  if (check.state === 'checking') {
    return (
      <View style={styles.status}>
        <ActivityIndicator size="small" />
        <Text style={[styles.statusLabel, { color: palette.muted }]}>Checking…</Text>
      </View>
    )
  }
  const [color, label] =
    check.state === 'ok'
      ? [palette.success, 'Connected']
      : check.state === 'error'
        ? [palette.danger, check.label]
        : [palette.muted, 'Status unknown']
  return (
    <View style={styles.status} accessible accessibilityLabel={`Connection: ${label}`}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.statusLabel, { color: check.state === 'idle' ? palette.muted : color }]}>
        {label}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  input: { flex: 1, fontSize: 16, fontFamily: fonts.mono, paddingVertical: 4 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  statusLabel: { fontSize: 16 },
})
