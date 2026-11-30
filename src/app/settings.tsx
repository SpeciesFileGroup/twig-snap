import { SessionSection } from '@/features/auth'
import { CaptureSettingsSection } from '@/features/capture'
import { RecordsDataSection } from '@/features/records'
import { SettingsScreen } from '@/features/settings'

export default function SettingsRoute() {
  return (
    <SettingsScreen session={<SessionSection />}>
      <CaptureSettingsSection />
      <RecordsDataSection />
    </SettingsScreen>
  )
}

export { ScreenError as ErrorBoundary } from '@/shared/components'
