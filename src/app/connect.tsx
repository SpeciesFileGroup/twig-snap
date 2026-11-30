import { ConnectScreen, type TaskQr } from '@/features/auth'

/** Quick mobile material binds its tokens to a composition (the task records are added to) */
const isCaptureTask = (qr: TaskQr) => qr.compositionId != null

export default function ConnectRoute() {
  return <ConnectScreen accept={isCaptureTask} />
}

export { ScreenError as ErrorBoundary } from '@/shared/components'
