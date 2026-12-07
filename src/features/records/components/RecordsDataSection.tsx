import { router } from 'expo-router'
import { Alert } from 'react-native'

import { ActionRow, Section } from '@/shared/components'

import { deleteAllRecords, useRecords } from '../store'

export function RecordsDataSection() {
  const count = useRecords((s) => s.records.length)

  const confirm = () =>
    Alert.alert(`Delete all ${count} records?`, 'Their photos are deleted too. Unsynced data is lost.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete all',
        style: 'destructive',
        onPress: () => {
          deleteAllRecords()
          router.back()
        },
      },
    ])

  return (
    <Section title="Data" footer="Records and photos are stored only on this device until they are synced.">
      <ActionRow
        label="Delete all"
        tone="danger"
        detail={count === 1 ? '1 record on this device' : `${count} records on this device`}
        disabled={!count}
        onPress={confirm}
      />
    </Section>
  )
}
