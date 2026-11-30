import { router } from 'expo-router'
import { Alert, Button } from 'react-native'

import { Row, Section } from '@/shared/components'
import { palette } from '@/shared/theme'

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
      <Row>
        <Button
          title={`Delete all records (${count})`}
          color={palette.danger}
          disabled={!count}
          onPress={confirm}
        />
      </Row>
    </Section>
  )
}
