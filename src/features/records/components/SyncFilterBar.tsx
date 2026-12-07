import { Pressable, StyleSheet, Text, View } from 'react-native'

import { tap } from '@/shared/device/haptics'
import { useAppTheme } from '@/shared/hooks'
import { palette } from '@/shared/theme'

import { SYNC_FILTER_LABEL, SYNC_FILTERS, type SyncFilter } from '../constants/syncFilters'

type Props = {
  value: SyncFilter
  counts: Record<SyncFilter, number>
  onChange: (filter: SyncFilter) => void
}

export function SyncFilterBar({ value, counts, onChange }: Props) {
  const { colors } = useAppTheme()

  return (
    <View
      style={[styles.bar, { backgroundColor: colors.card, borderBottomColor: colors.border }]}
      accessibilityRole="tablist"
    >
      {SYNC_FILTERS.map((filter) => {
        const selected = filter === value
        const label = SYNC_FILTER_LABEL[filter]
        return (
          <Pressable
            key={filter}
            onPress={() => {
              if (selected) return
              tap()
              onChange(filter)
            }}
            hitSlop={4}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={`${label}, ${counts[filter]} records`}
            style={({ pressed }) => [
              styles.chip,
              selected
                ? { backgroundColor: colors.primary, borderColor: colors.primary }
                : { borderColor: colors.border },
              pressed && !selected && styles.pressed,
            ]}
          >
            <Text style={[styles.label, { color: selected ? colors.onPrimary : colors.text }]}>{label}</Text>
            <Text style={[styles.count, { color: selected ? colors.onPrimary : palette.muted }]}>
              {counts[filter]}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  pressed: { opacity: 0.6 },
  label: { fontSize: 13, fontWeight: '600' },
  count: { fontSize: 13, fontVariant: ['tabular-nums'] },
})
