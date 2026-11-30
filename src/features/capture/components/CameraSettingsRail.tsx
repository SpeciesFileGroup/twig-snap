import { updateSettings, useSettings } from '@/features/settings'
import type { IconName } from '@/shared/components'
import { CAPTURE_ASPECTS, type CaptureAspect, type Light } from '@/shared/device/camera'

import { CameraToolRail } from './CameraToolRail'

const LIGHT_ICON: Record<Light, IconName> = { off: 'flashOff', flash: 'flashOn', torch: 'torch' }
const LIGHT_LABEL: Record<Light, string> = { off: 'Flash: Off', flash: 'Flash: On', torch: 'Torch: On' }
const ASPECT_HINT: Record<CaptureAspect, string> = {
  full: 'Full screen',
  '3:4': '3:4 (full resolution)',
  '9:16': '9:16',
  '1:1': '1:1',
}
const nextAspect = (aspect: CaptureAspect) =>
  CAPTURE_ASPECTS[(CAPTURE_ASPECTS.indexOf(aspect) + 1) % CAPTURE_ASPECTS.length]!

type Props = { light: Light; onLightPress: () => void }

export function CameraSettingsRail({ light, onLightPress }: Props) {
  const aspect = useSettings((s) => s.captureAspect)
  return (
    <CameraToolRail
      tools={[
        {
          key: 'light',
          icon: LIGHT_ICON[light],
          label: 'Flash',
          hint: LIGHT_LABEL[light],
          active: light !== 'off',
          onPress: onLightPress,
        },
        {
          key: 'aspect',
          icon: 'gallery',
          text: aspect === 'full' ? 'Full' : aspect,
          label: 'Photo aspect',
          hint: `Aspect: ${ASPECT_HINT[aspect]}`,
          active: false,
          onPress: () => updateSettings({ captureAspect: nextAspect(aspect) }),
        },
      ]}
    />
  )
}
