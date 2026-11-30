import { SymbolView, type SymbolViewProps } from 'expo-symbols'
import type { ColorValue } from 'react-native'

const ICONS = {
  camera: { ios: 'camera.fill', android: 'photo_camera', web: 'photo_camera' },
  gallery: { ios: 'photo.on.rectangle', android: 'photo_library', web: 'photo_library' },
  settings: { ios: 'gearshape', android: 'settings', web: 'settings' },
  delete: { ios: 'trash', android: 'delete', web: 'delete' },
  add: { ios: 'plus', android: 'add', web: 'add' },
  more: { ios: 'ellipsis.circle', android: 'more_vert', web: 'more_vert' },
  edit: { ios: 'pencil', android: 'edit', web: 'edit' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  check: { ios: 'checkmark', android: 'check', web: 'check' },
  undo: { ios: 'arrow.uturn.backward', android: 'undo', web: 'undo' },
  sync: { ios: 'arrow.triangle.2.circlepath', android: 'sync', web: 'sync' },
  text: { ios: 'text.viewfinder', android: 'document_scanner', web: 'document_scanner' },
  codes: { ios: 'qrcode.viewfinder', android: 'qr_code_scanner', web: 'qr_code_scanner' },
  warning: { ios: 'exclamationmark.triangle.fill', android: 'warning', web: 'warning' },
  next: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  back: { ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' },
  flashOff: { ios: 'bolt.slash.fill', android: 'flash_off', web: 'flash_off' },
  flashOn: { ios: 'bolt.fill', android: 'flash_on', web: 'flash_on' },
  torch: { ios: 'flashlight.on.fill', android: 'flashlight_on', web: 'flashlight_on' },
} satisfies Record<string, Extract<SymbolViewProps['name'], object>>

export type IconName = keyof typeof ICONS

type Props = { name: IconName; size?: number; color: ColorValue }

export function Icon({ name, size = 24, color }: Props) {
  return <SymbolView name={ICONS[name]} size={size} tintColor={color} />
}
