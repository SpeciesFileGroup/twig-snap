import { useState } from 'react'

import { getSettings, updateSettings } from '@/features/settings'
import type { Light } from '@/shared/device/camera'

const NEXT_LIGHT: Record<Light, Light> = { off: 'flash', flash: 'torch', torch: 'off' }

/** Flash and torch, cycled off → flash → torch. The flash is remembered between captures; the torch always starts off */
export function useCaptureLight() {
  const [light, setLight] = useState<Light>(() => (getSettings().captureFlash ? 'flash' : 'off'))
  const cycleLight = () => {
    const next = NEXT_LIGHT[light]
    setLight(next)
    updateSettings({ captureFlash: next === 'flash' })
  }
  return { light, cycleLight }
}
