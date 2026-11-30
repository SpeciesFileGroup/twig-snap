import { router, useLocalSearchParams } from 'expo-router'

import { useRecordTextReader } from '@/features/capture'
import { RecordDetailScreen } from '@/features/records'
import { retryRecord } from '@/features/sync'

export default function RecordRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const textReader = useRecordTextReader(id)

  return (
    <RecordDetailScreen
      id={id}
      onAddPhotos={() => router.push({ pathname: '/capture', params: { recordId: id } })}
      onReadText={(uri) => void textReader.readText(uri)}
      readingText={textReader.busy}
      onRetrySync={() => void retryRecord(id)}
    />
  )
}

export { ScreenError as ErrorBoundary } from '@/shared/components'
