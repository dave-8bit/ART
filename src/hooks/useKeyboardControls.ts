import { useEffect } from 'react'
import type { SolfegeSyllable } from '../constants/music'

export interface KeyboardControlsOptions {
  onNoteStart: (syllable: SolfegeSyllable) => void
  onNoteEnd: () => void
}

const KEY_TO_SYLLABLE: Record<string, SolfegeSyllable> = {
  a: 'DO',
  s: 'RE',
  d: 'MI',
  f: 'FA',
  g: 'SOH',
  h: 'LA',
  j: 'TI',
  k: 'DO_HIGH',
}

export function useKeyboardControls({
  onNoteStart,
  onNoteEnd,
}: KeyboardControlsOptions): void {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const syllable = KEY_TO_SYLLABLE[event.key.toLowerCase()]
      if (syllable && !event.repeat) onNoteStart(syllable)
    }

    const handleKeyUp = (event: KeyboardEvent) => {
      if (KEY_TO_SYLLABLE[event.key.toLowerCase()]) onNoteEnd()
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [onNoteEnd, onNoteStart])
}
