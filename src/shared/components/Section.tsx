import type { ReactNode } from 'react'
import { StyleSheet, Switch, Text, View } from 'react-native'

import { useAppTheme } from '@/shared/hooks'
import { palette } from '@/shared/theme'

import { Button, type ButtonTone } from './Button'

type SectionProps = { title?: string; footer?: string; children: ReactNode }

export function Section({ title, footer, children }: SectionProps) {
  const { colors } = useAppTheme()
  return (
    <View style={styles.section}>
      {title && <Text style={styles.title}>{title}</Text>}
      <View style={[styles.group, { backgroundColor: colors.card }]}>{children}</View>
      {footer && <Text style={styles.footer}>{footer}</Text>}
    </View>
  )
}

type SwitchRowProps = { label: string; hint?: string; value: boolean; onChange: (value: boolean) => void }

export function SwitchRow({ label, hint, value, onChange }: SwitchRowProps) {
  const { colors } = useAppTheme()
  return (
    <View style={[styles.row, { borderBottomColor: colors.border }]}>
      <View style={styles.flex}>
        <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
        {hint && <Text style={styles.hint}>{hint}</Text>}
      </View>
      <Switch value={value} onValueChange={onChange} accessibilityLabel={label} />
    </View>
  )
}

type ActionRowProps = {
  label: string
  onPress: () => void
  disabled?: boolean
  tone?: ButtonTone
  /** Shown under the status; `hintTone` colors it (e.g. danger for an error) */
  hint?: string
  hintTone?: 'muted' | 'danger'
  /** Left-hand side: a status, spinner or value */
  detail?: ReactNode
}

/** A settings row with a button on the right, and its status and hint on the left. */
export function ActionRow({
  label,
  onPress,
  disabled,
  tone,
  hint,
  hintTone = 'muted',
  detail,
}: ActionRowProps) {
  const { colors } = useAppTheme()
  return (
    <View style={[styles.row, { borderBottomColor: colors.border }]}>
      <View style={styles.flex}>
        {typeof detail === 'string' ? <Text style={styles.detail}>{detail}</Text> : detail}
        {hint && <Text style={[styles.hint, { color: palette[hintTone] }]}>{hint}</Text>}
      </View>
      <Button title={label} onPress={onPress} disabled={disabled} tone={tone} accessibilityHint={hint} />
    </View>
  )
}

type RowProps = { children: ReactNode }

export function Row({ children }: RowProps) {
  const { colors } = useAppTheme()
  return <View style={[styles.row, { borderBottomColor: colors.border }]}>{children}</View>
}

const styles = StyleSheet.create({
  section: { marginTop: 20 },
  title: { color: palette.muted, fontSize: 13, textTransform: 'uppercase', marginBottom: 6, marginLeft: 4 },
  footer: { color: palette.muted, fontSize: 13, marginTop: 6, marginHorizontal: 4 },
  group: { borderRadius: 12, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  flex: { flex: 1 },
  label: { fontSize: 16 },
  hint: { color: palette.muted, fontSize: 13, marginTop: 2 },
  detail: { color: palette.muted, fontSize: 16 },
})
