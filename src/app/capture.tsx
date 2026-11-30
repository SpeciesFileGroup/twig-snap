import { useLocalSearchParams } from 'expo-router'

import { CaptureScreen } from '@/features/capture'

export default function CaptureRoute() {
  const { recordId } = useLocalSearchParams<{ recordId?: string }>()

  return <CaptureScreen recordId={recordId} />
}

export { ScreenError as ErrorBoundary } from '@/shared/components'
