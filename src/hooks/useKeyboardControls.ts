import { useEffect, useRef } from 'react'
import type { SolfegeSyllable } from '../constants/music'

export interface KeyboardControlsOptions {
  onNoteStart: (syllable: SolfegeSyllable) => void
  onNoteEnd: (syllable: SolfegeSyllable) => void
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

function isEditableTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement)
  )
}

export function useKeyboardControls({
  onNoteStart,
  onNoteEnd,
}: KeyboardControlsOptions): void {
  const pressedKeys = useRef(new Map<string, SolfegeSyllable>())

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase()
      const syllable = KEY_TO_SYLLABLE[key]
      if (!syllable || event.repeat || isEditableTarget(event.target)) return

      event.preventDefault()
      pressedKeys.current.set(key, syllable)
      onNoteStart(syllable)
    }

    const handleKeyUp = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase()
      const syllable = pressedKeys.current.get(key)
      if (!syllable) return

      pressedKeys.current.delete(key)
      onNoteEnd(syllable)
    }

    const clearPressedKeys = () => {
      pressedKeys.current.clear()
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    window.addEventListener('blur', clearPressedKeys)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      window.removeEventListener('blur', clearPressedKeys)
    }
  }, [onNoteEnd, onNoteStart])
}
