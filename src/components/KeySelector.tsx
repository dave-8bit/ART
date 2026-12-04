import { AnimatePresence, m } from 'framer-motion'
import {
  MUSICAL_KEYS,
  SAX_VOICES,
  SAX_VOICE_LABELS,
  type MusicalKey,
  type SaxVoice,
} from '../constants/music'

export interface KeySelectorProps {
  value: MusicalKey
  octaveOffset: number
  voice: SaxVoice
  onChange: (key: MusicalKey) => void
  onOctaveChange: (octaveOffset: number) => void
  onVoiceChange: (voice: SaxVoice) => void
}

const OCTAVE_OFFSETS = [-1, 0, 1] as const

export function KeySelector({
  value,
  octaveOffset,
  voice,
  onChange,
  onOctaveChange,
  onVoiceChange,
}: KeySelectorProps) {
  return (
    <m.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
      className="flex flex-wrap items-end gap-5"
    >
      <label className="flex flex-col gap-2 text-sm font-semibold text-sky-100">
        Musical key
        <select
          className="min-w-24 rounded-xl border border-sky-800 bg-[#081b2b] px-3 py-2.5 text-sky-100 shadow-sm outline-none focus:border-green-500 focus:ring-2 focus:ring-green-800"
          value={value}
          onChange={(event) => {
            const key = MUSICAL_KEYS.find(
              (candidate) => candidate === event.currentTarget.value,
            )
            if (key) onChange(key)
          }}
        >
          {MUSICAL_KEYS.map((key) => (
            <option key={key} value={key}>
              {key.replace('b', '♭')}
            </option>
          ))}
        </select>
          <AnimatePresence mode="wait" initial={false}>
            <m.span
              key={value}
              className="text-xs font-semibold text-green-300"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.16 }}
              aria-live="polite"
            >
              Key of {value.replace('b', '♭')}
            </m.span>
          </AnimatePresence>
      </label>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-semibold text-sky-100">
          Octave shift
        </legend>
        <div className="flex overflow-hidden rounded-xl border border-sky-800 bg-[#081b2b] shadow-sm">
          {OCTAVE_OFFSETS.map((offset) => (
            <m.button
              key={offset}
              type="button"
              aria-pressed={octaveOffset === offset}
              className={`relative min-w-12 touch-manipulation px-3 py-2.5 text-sm font-bold ${
                octaveOffset === offset
                  ? 'text-white'
                  : 'text-sky-200 hover:bg-[#0e3a5d]'
              }`}
              whileTap={{ scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              onClick={() => onOctaveChange(offset)}
            >
              <AnimatePresence initial={false}>
                {octaveOffset === offset && (
                  <m.span
                    key={`selected-${offset}`}
                    className="absolute inset-0 rounded-lg bg-green-600"
                    initial={{ opacity: 0, scale: 0.88 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.88 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 36 }}
                  />
                )}
              </AnimatePresence>
              <span className="relative z-10">
                {offset > 0 ? `+${offset}` : offset}
              </span>
            </m.button>
          ))}
        </div>
      </fieldset>

      <label className="flex flex-col gap-2 text-sm font-semibold text-sky-100">
        Voice
        <select
          className="min-w-44 rounded-xl border border-sky-800 bg-[#081b2b] px-3 py-2.5 text-sky-100 shadow-sm outline-none focus:border-green-500 focus:ring-2 focus:ring-green-800"
          value={voice}
          onChange={(event) => {
            const selectedVoice = SAX_VOICES.find(
              (candidate) => candidate === event.currentTarget.value,
            )
            if (selectedVoice) onVoiceChange(selectedVoice)
          }}
        >
          {SAX_VOICES.map((option) => (
            <option key={option} value={option}>
              {SAX_VOICE_LABELS[option]}
            </option>
          ))}
        </select>
      </label>
    </m.div>
  )
}
