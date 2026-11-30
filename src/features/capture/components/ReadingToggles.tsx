import { updateSettings, useSettings } from '@/features/settings'

import { CameraToolRail } from './CameraToolRail'

export function ReadingToggles() {
  const readBarcodes = useSettings((s) => s.captureReadBarcodes)
  const readText = useSettings((s) => s.captureReadText)
  return (
    <CameraToolRail
      tools={[
        {
          key: 'codes',
          icon: 'codes',
          label: 'Scan barcodes and QR codes',
          hint: `Scan codes: ${readBarcodes ? 'On' : 'Off'}`,
          active: readBarcodes,
          isSwitch: true,
          onPress: () => updateSettings({ captureReadBarcodes: !readBarcodes }),
        },
        {
          key: 'text',
          icon: 'text',
          label: 'Transcribe label text (OCR)',
          hint: `Transcribe text: ${readText ? 'On' : 'Off'}`,
          active: readText,
          isSwitch: true,
          onPress: () => updateSettings({ captureReadText: !readText }),
        },
      ]}
    />
  )
}
