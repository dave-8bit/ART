import { useCallback } from 'react'
import { releaseSaxNote, startSaxNote } from '../audio/saxAudio'

export interface SaxAudioControls {
  startNote: (note: string) => Promise<void>
  releaseNote: () => void
}

export function useSaxAudio(): SaxAudioControls {
  const startNote = useCallback((note: string) => startSaxNote(note), [])
  const releaseNote = useCallback(() => releaseSaxNote(), [])

  return { startNote, releaseNote }
}
