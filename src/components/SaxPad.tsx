import type { PointerEvent } from 'react'
import type { SolfegeSyllable } from '../constants/music'

export interface SaxPadProps {
  syllable: SolfegeSyllable
  note: string
  isActive?: boolean
  onPressStart: (note: string) => void
  onPressEnd: () => void
}

export function SaxPad({
  syllable,
  note,
  isActive = false,
  onPressStart,
  onPressEnd,
}: SaxPadProps) {
  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    onPressStart(note)
  }

  return (
    <button
      type="button"
      aria-pressed={isActive}
      className="rounded-xl border border-slate-200 bg-white px-5 py-4 font-semibold text-slate-900 shadow-sm"
      onPointerDown={handlePointerDown}
      onPointerUp={onPressEnd}
      onPointerCancel={onPressEnd}
    >
      <span className="block text-lg">{syllable.replace('_HIGH', '')}</span>
      <span className="block text-sm font-normal text-slate-500">{note}</span>
    </button>
  )
}
