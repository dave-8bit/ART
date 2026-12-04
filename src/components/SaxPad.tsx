import { useRef, type PointerEvent } from 'react'
import { m } from 'framer-motion'
import type { SolfegeSyllable } from '../constants/music'

export interface SaxPadProps {
  syllable: SolfegeSyllable
  note: string
  shortcut: string
  isActive?: boolean
  onPressStart: (note: string) => void
  onPressEnd: (note: string) => void
}

export function SaxPad({
  syllable,
  note,
  shortcut,
  isActive = false,
  onPressStart,
  onPressEnd,
}: SaxPadProps) {
  const activePointer = useRef<number | null>(null)
  const label = syllable === 'DO_HIGH' ? 'DO' : syllable

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (activePointer.current !== null) return
    activePointer.current = event.pointerId
    event.currentTarget.setPointerCapture(event.pointerId)
    onPressStart(note)
  }

  const handlePointerEnd = (event: PointerEvent<HTMLButtonElement>) => {
    if (activePointer.current !== event.pointerId) return
    activePointer.current = null
    onPressEnd(note)
  }

  const handlePointerLeave = (event: PointerEvent<HTMLButtonElement>) => {
    if (
      activePointer.current === event.pointerId &&
      !event.currentTarget.hasPointerCapture(event.pointerId)
    ) {
      handlePointerEnd(event)
    }
  }

  return (
    <m.button
      type="button"
      aria-label={`${label}, ${note}, keyboard ${shortcut}`}
      aria-pressed={isActive}
      className={`min-h-20 touch-manipulation select-none rounded-2xl border px-4 py-5 text-left shadow-md outline-none focus-visible:ring-2 focus-visible:ring-green-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#06131f] sm:px-5 ${
        isActive
          ? 'border-green-300 bg-green-600 text-white'
          : 'border-sky-400 bg-[#164e78] text-sky-50 hover:border-sky-300 hover:bg-[#1b5b87]'
      }`}
      animate={
        isActive
          ? {
              y: -3,
              scale: [1.02, 1.045, 1.02],
              boxShadow: [
                '0 0 0 0 rgba(34, 197, 94, 0.35)',
                '0 0 0 8px rgba(34, 197, 94, 0.08)',
                '0 0 0 0 rgba(34, 197, 94, 0.35)',
              ],
            }
          : {
              y: 0,
              scale: 1,
              boxShadow: '0 4px 8px rgba(2, 132, 199, 0.16)',
            }
      }
      transition={
        isActive
          ? {
              y: { type: 'spring', stiffness: 500, damping: 28 },
              scale: { duration: 1.25, repeat: Infinity, ease: 'easeInOut' },
              boxShadow: {
                duration: 1.25,
                repeat: Infinity,
                ease: 'easeInOut',
              },
            }
          : { type: 'spring', stiffness: 520, damping: 30 }
      }
      whileTap={{ scale: 0.94 }}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerEnd}
      onPointerLeave={handlePointerLeave}
      onPointerCancel={handlePointerEnd}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="text-2xl font-extrabold tracking-wide text-white">
          {label}
        </span>
        <span
          className={`rounded-md px-2 py-1 text-xs font-bold ${
            isActive
              ? 'bg-white/20 text-white'
              : 'border border-sky-300/50 bg-[#06131f]/80 text-white'
          }`}
        >
          {shortcut}
        </span>
      </span>
      <span
        className={`mt-2 block text-base font-semibold ${
          isActive ? 'text-green-50' : 'text-sky-100'
        }`}
      >
        {note}
        {syllable === 'DO_HIGH' && (
          <span className="ml-1 text-xs opacity-80">high</span>
        )}
      </span>
    </m.button>
  )
}
