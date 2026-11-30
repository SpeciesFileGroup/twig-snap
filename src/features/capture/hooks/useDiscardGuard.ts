import { usePreventRemove } from 'expo-router/react-navigation'
import { Alert } from 'react-native'

type Options = {
  /** There are photos that would be lost */
  hasPhotos: boolean
  /** Photos go to an existing record (else they make a new one) */
  adding: boolean
  /** The review is open: back closes it instead of leaving */
  reviewOpen: boolean
  closeReview: () => void
  discard: () => void
}

/**
 * Leaving with photos (close button, Android back) asks first; they are lost otherwise.
 * Returns `allowLeave`, to call before leaving once the photos are saved.
 */
export function useDiscardGuard({ hasPhotos, adding, reviewOpen, closeReview, discard }: Options) {
  return usePreventRemove(hasPhotos, ({ repeat }) => {
    // Back from the review (Android back button) goes to the camera, not out of the capture
    if (reviewOpen) {
      closeReview()
      return
    }
    Alert.alert(
      adding ? 'Discard these photos?' : 'Discard this collection object?',
      adding ? 'They are not added to the record.' : 'The photos taken are deleted.',
      [
        { text: 'Keep editing', style: 'cancel' },
        {
          text: 'Discard',
          style: 'destructive',
          onPress: () => {
            discard()
            repeat()
          },
        },
      ],
    )
  })
}
