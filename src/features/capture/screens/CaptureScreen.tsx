import { router } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { Alert, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { MAX_PHOTOS_PER_RECORD, useRecords } from '@/features/records'
import { useSettings } from '@/features/settings'
import { BottomSheet, BusyOverlay } from '@/shared/components'
import {
  CameraMessage,
  type CameraPreviewHandle,
  CameraPreview,
  RoundButton,
  UIRotationContext,
  useCameraAccess,
} from '@/shared/device/camera'
import { notify } from '@/shared/device/haptics'

import { CameraSettingsRail } from '../components/CameraSettingsRail'
import { CaptureControls } from '../components/CaptureControls'
import { DraftReview } from '../components/DraftReview'
import { ReadingToggles } from '../components/ReadingToggles'
import { StatusPill } from '../components/StatusPill'
import { useCaptureDraft } from '../hooks/useCaptureDraft'
import { useCaptureLight } from '../hooks/useCaptureLight'
import { useDiscardGuard } from '../hooks/useDiscardGuard'
import { useSaveDraft } from '../hooks/useSaveDraft'
import { pickPhotoAssets } from '../services/photoSource'
import { captureStatus } from '../utils/captureStatus'
import { summarizeDraft } from '../utils/draftSummary'

type Props = {
  /** Adds the photos to this record instead of creating a new one */
  recordId?: string
}

/**
 * Camera for a collection object: take (or pick) as many photos as needed — specimen, labels — and
 * create a single record from all of them, or add them to an existing record (`recordId`).
 * Barcode and text reading can be turned off per photo.
 */
export function CaptureScreen({ recordId }: Props) {
  const insets = useSafeAreaInsets()
  const access = useCameraAccess()
  const camera = useRef<CameraPreviewHandle>(null)
  const [cameraReady, setCameraReady] = useState(false)
  // Controls covering the bottom of the camera (the zoom chip goes above them)
  const [panelHeight, setPanelHeight] = useState(0)
  // Phone held sideways (the screen stays portrait): controls turn to stay upright
  const [uiRotation, setUIRotation] = useState(0)
  const [shooting, setShooting] = useState(false)
  // Second step, full screen over the paused camera: review what will be saved, then save it
  const [reviewOpen, setReviewOpen] = useState(false)
  const { light, cycleLight } = useCaptureLight()

  const cameraErrorShown = useRef(false)
  const onCameraError = (error: Error) => {
    console.error('Camera error', error)
    if (cameraErrorShown.current) return
    cameraErrorShown.current = true
    Alert.alert('Camera problem', error.message)
  }

  const readText = useSettings((s) => s.captureReadText)
  const readBarcodes = useSettings((s) => s.captureReadBarcodes)
  const aspect = useSettings((s) => s.captureAspect)
  const draft = useCaptureDraft()
  const { photos } = draft
  const target = useRecords((s) => (recordId ? s.records.find((r) => r.id === recordId) : undefined))
  const adding = !!recordId
  const room = MAX_PHOTOS_PER_RECORD - (target?.photos.length ?? 0) - photos.length
  const limitReached = room <= 0
  const reviewing = reviewOpen && photos.length > 0

  // The limit isn't shown until it is reached; then it explains why the shutter is off
  useEffect(() => {
    if (limitReached) notify('warning')
  }, [limitReached])

  const allowLeave = useDiscardGuard({
    hasPhotos: photos.length > 0,
    adding,
    reviewOpen,
    closeReview: () => setReviewOpen(false),
    discard: draft.clear,
  })
  const saving = useSaveDraft({ draft, recordId, target, allowLeave })

  /** Removes a photo; removing the last one from the review goes back to the camera */
  const removeDraftPhoto = (id: string) => {
    if (photos.length === 1) setReviewOpen(false)
    draft.remove(id)
  }

  const takePhoto = async () => {
    if (!camera.current || shooting || limitReached) return
    setShooting(true)
    try {
      const { uri, width, height } = await camera.current.takePhoto()
      draft.add([{ uri, width, height, source: 'camera', readText, readBarcodes }])
    } catch (e) {
      Alert.alert('Could not take the photo', e instanceof Error ? e.message : undefined)
    } finally {
      setShooting(false)
    }
  }

  const pickFromGallery = async () => {
    if (limitReached) return
    const picked = await pickPhotoAssets(room)
    draft.add(picked.map((p) => ({ ...p, source: 'gallery', readText, readBarcodes })))
  }

  const { codes } = summarizeDraft(photos.flatMap((p) => p.analysis ?? []))
  const status = captureStatus({
    codes,
    limitReached,
    limit: MAX_PHOTOS_PER_RECORD,
    adding,
    photoCount: photos.length,
    targetIdentifier: target?.identifier,
  })

  return (
    <UIRotationContext value={uiRotation}>
      <View style={styles.screen}>
        {access.hasPermission ? (
          <CameraPreview
            ref={camera}
            light={light}
            aspect={aspect}
            active={access.visible && !reviewing}
            onReadyChange={setCameraReady}
            onError={onCameraError}
            onUIRotationChange={setUIRotation}
            bottomInset={panelHeight}
          />
        ) : (
          <CameraMessage
            text="The camera is used to photograph the specimen and its labels."
            action={access.canRequestPermission ? 'Allow camera' : 'Open settings'}
            onAction={access.requestAgain}
          />
        )}

        <View style={[styles.close, { top: insets.top + 8 }]}>
          <RoundButton icon="close" label="Close" onPress={() => router.back()} />
        </View>
        {!!status.text && (
          <View style={[styles.pillRow, { top: insets.top + 8 }]} pointerEvents="none">
            <StatusPill
              text={status.text}
              icon={status.aboutCodes ? 'codes' : undefined}
              tone={status.tone}
              // A new identifier (or another code) found: make sure the user notices
              highlightKey={codes.map((c) => c.value).join('|') || undefined}
            />
          </View>
        )}
        <View style={[styles.topRight, { top: insets.top + 8 }]} pointerEvents="box-none">
          <CameraSettingsRail light={light} onLightPress={cycleLight} />
        </View>
        {/* A little below the middle of the free area between the top controls and the panel */}
        <View
          style={[styles.sideRail, { top: insets.top + 64, bottom: panelHeight + 52 }]}
          pointerEvents="box-none"
        >
          <View style={styles.above} pointerEvents="none" />
          <ReadingToggles />
          <View style={styles.below} pointerEvents="none" />
        </View>

        {/* No band across the screen: a soft shade keeps the controls readable over the preview */}
        <View style={[styles.shade, { height: panelHeight + 60 }]} pointerEvents="none" />
        <CaptureControls
          photos={photos}
          adding={adding}
          cameraReady={cameraReady}
          shooting={shooting}
          limitReached={limitReached}
          onGallery={() => void pickFromGallery()}
          onShutter={() => void takePhoto()}
          onReview={() => setReviewOpen(true)}
          onHeightChange={setPanelHeight}
          bottomInset={insets.bottom}
        />

        {reviewing && (
          <DraftReview
            photos={photos}
            target={target}
            adding={adding}
            onBack={() => setReviewOpen(false)}
            onCommit={() => void saving.save()}
            onRetry={draft.retry}
            onRemove={removeDraftPhoto}
          />
        )}
        <BottomSheet
          visible={!!saving.choices}
          onClose={saving.closeChoices}
          title="Several codes found. Which one identifies this collection object?"
          actions={(saving.choices ?? []).map((code) => ({
            label: code.format ? `${code.value}  ·  ${code.format}` : code.value,
            icon: 'codes' as const,
            onPress: () => saving.chooseCode(code),
          }))}
        />
        {saving.busy && <BusyOverlay message={saving.busy} />}
      </View>
    </UIRotationContext>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000' },
  close: { position: 'absolute', left: 16 },
  topRight: { position: 'absolute', right: 16 },
  sideRail: { position: 'absolute', right: 16, left: 16, alignItems: 'flex-end' },
  above: { flex: 3 },
  below: { flex: 2 },
  shade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundImage: 'linear-gradient(to bottom, rgba(0,0,0,0), rgba(0,0,0,0.55))',
  },
  pillRow: {
    position: 'absolute',
    left: 72,
    right: 72,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
