import { Platform } from 'react-native'

import { PHOTO_QUALITY } from '@/features/records'
import { updateSettings, useSettings } from '@/features/settings'
import { Section, SwitchRow } from '@/shared/components'

import { OCR_LANGUAGES } from '../utils/languages'

/** Settings sections of the capture flow: duplicate codes, photo size and (iOS) OCR languages */
export function CaptureSettingsSection() {
  const settings = useSettings()

  const toggleLanguage = (code: string, on: boolean) => {
    const next = on ? [...settings.ocrLanguages, code] : settings.ocrLanguages.filter((c) => c !== code)
    if (next.length) updateSettings({ ocrLanguages: next })
  }

  return (
    <>
      <Section title="Scanning">
        <SwitchRow
          label="Allow duplicate codes"
          value={settings.allowDuplicates}
          onChange={(v) => updateSettings({ allowDuplicates: v })}
        />
      </Section>

      <Section
        title="Photos"
        footer={
          settings.photoQuality === PHOTO_QUALITY.original
            ? 'Photos are kept at full resolution (about 3–5 MB each).'
            : 'Photos are kept at up to 1600 px (about 0.5 MB each). Enough to read labels, less detail of the specimen. Applies to new photos.'
        }
      >
        <SwitchRow
          label="Reduce photo size"
          hint="Saves storage space"
          value={settings.photoQuality === PHOTO_QUALITY.reduced}
          onChange={(v) =>
            updateSettings({ photoQuality: v ? PHOTO_QUALITY.reduced : PHOTO_QUALITY.original })
          }
        />
      </Section>

      {Platform.OS === 'ios' && (
        <Section title="Label text languages" footer="Read on device with Apple Vision.">
          {OCR_LANGUAGES.map((l) => (
            <SwitchRow
              key={l.code}
              label={l.label}
              value={settings.ocrLanguages.includes(l.code)}
              onChange={(v) => toggleLanguage(l.code, v)}
            />
          ))}
        </Section>
      )}
    </>
  )
}
