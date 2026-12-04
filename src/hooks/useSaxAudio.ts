import { useCallback, useSyncExternalStore } from 'react'
import {
  getSaxAudioStatus,
  getSaxWaveform,
  releaseAllSaxNotes,
  releaseSaxBackingPad,
  releaseSaxNote,
  setSaxVoice,
  setSaxVibrato,
  startSaxRecording,
  startSaxBackingPad,
  startSaxNote,
  stopSaxRecordingAsWav,
  subscribeSaxAudioStatus,
  type SaxAudioStatus,
} from '../audio/saxAudio'
import type { SaxVoice } from '../constants/music'

export interface SaxAudioControls extends SaxAudioStatus {
  startNote: (note: string) => Promise<void>
  releaseNote: (note?: string) => void
  releaseAllNotes: () => void
  startBackingPad: (note: string) => Promise<void>
  releaseBackingPad: () => void
  setVibrato: (amount: number) => void
  readWaveform: () => Float32Array
  setVoice: (voice: SaxVoice) => void
  startRecording: () => Promise<void>
  stopRecordingAsWav: () => Promise<Blob>
}

export function useSaxAudio(): SaxAudioControls {
  const status = useSyncExternalStore(
    subscribeSaxAudioStatus,
    getSaxAudioStatus,
    getSaxAudioStatus,
  )
  const startNote = useCallback((note: string) => startSaxNote(note), [])
  const releaseNote = useCallback(
    (note?: string) => releaseSaxNote(note),
    [],
  )
  const releaseAllNotes = useCallback(() => releaseAllSaxNotes(), [])
  const startBackingPad = useCallback(
    (note: string) => startSaxBackingPad(note),
    [],
  )
  const releaseBackingPad = useCallback(() => releaseSaxBackingPad(), [])
  const setVibrato = useCallback((amount: number) => setSaxVibrato(amount), [])
  const readWaveform = useCallback(() => getSaxWaveform(), [])
  const setVoice = useCallback((voice: SaxVoice) => setSaxVoice(voice), [])
  const startRecording = useCallback(() => startSaxRecording(), [])
  const stopRecordingAsWav = useCallback(() => stopSaxRecordingAsWav(), [])

  return {
    ...status,
    startNote,
    releaseNote,
    releaseAllNotes,
    startBackingPad,
    releaseBackingPad,
    setVibrato,
    readWaveform,
    setVoice,
    startRecording,
    stopRecordingAsWav,
  }
}
