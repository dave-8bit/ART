import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import {
  getSolfègeNote,
  SOLFEGE_SYLLABLES,
  type MusicalKey,
  type SolfegeSyllable,
} from '../constants/music'
import { DEFAULT_PRESET } from './defaultPreset'

export type PlaybackTempo = number

export interface SequenceStep {
  tokenIndex: number
  durationBeats: number
  kind: 'note' | 'rest' | 'breath' | 'break' | 'tempo'
  bpm?: number
  octaveShift?: number
  syllable?: SolfegeSyllable
}

export interface PresetMelody {
  name: string
  notes: string
  key: MusicalKey
  octave: -1 | 0 | 1
  tempo: PlaybackTempo
}

export interface NotesReaderProps {
  value: string
  activeKey: MusicalKey
  octave: number
  tempo: PlaybackTempo
  activeTokenIndex: number | null
  isPlaying: boolean
  isManualActive: boolean
  manualStepNumber: number
  naturalPhraseBreaths: boolean
  isLooping: boolean
  backingPadEnabled: boolean
  isRecording: boolean
  isRecordingStarting: boolean
  isExporting: boolean
  onChange: (value: string) => void
  onPlay: (
    syllable: SolfegeSyllable,
    tokenIndex: number,
    octaveShift: number,
  ) => void
  onPlaySequence: (
    sequence: SequenceStep[],
    tempo: PlaybackTempo,
    speedScale: number,
  ) => void
  onStep: (sequence: SequenceStep[]) => void
  onStop: () => void
  onTempoChange: (tempo: PlaybackTempo) => void
  onLoopChange: (enabled: boolean) => void
  onBackingPadChange: (enabled: boolean) => void
  onDetectedKeyChange: (key: MusicalKey) => void
  onDetectedTempoChange: (tempo: PlaybackTempo) => void
  onNaturalPhraseBreathsChange: (enabled: boolean) => void
  onPresetSelect: (preset: PresetMelody) => void
  onSequenceChange: (sequence: SequenceStep[]) => void
  onCopyShareLink: () => Promise<void>
  onToggleRecording: () => void
}

type ReaderTokenKind =
  | 'note'
  | 'hold'
  | 'rest'
  | 'breath'
  | 'break'
  | 'tempo'
  | 'keyHeader'
  | 'groupStart'
  | 'groupEnd'
  | 'fastJoin'
  | 'extra'

interface ReaderToken {
  text: string
  kind: ReaderTokenKind
  syllable?: SolfegeSyllable
  octaveShift?: number
  key?: MusicalKey
  bpm?: number
  durationBeats?: number
}

const KEY_NAMES: Record<string, MusicalKey> = {
  C: 'C',
  EB: 'Eb',
  'E♭': 'Eb',
  F: 'F',
  G: 'G',
  BB: 'Bb',
  'B♭': 'Bb',
}

function isValidTempo(value: number): boolean {
  return Number.isInteger(value) && value >= 40 && value <= 240
}

function getTempoFromToken(text: string): number | undefined {
  const match = text.match(/(?:bpm|tempo)\s*:\s*(\d{2,3})|@(\d{2,3})/i)
  const bpm = Number(match?.[1] ?? match?.[2])
  return isValidTempo(bpm) ? bpm : undefined
}

function getKeyFromToken(text: string): MusicalKey | undefined {
  const match = text.match(
    /\bkey(?:\s+of)?\s*:?\s*(C|E[♭b]|F|G|B[♭b])(?=$|[\s,;])/i,
  )
  if (!match) return undefined
  const name = match[1].toUpperCase()
  return KEY_NAMES[name]
}

const TEMPO_OPTIONS: { value: PlaybackTempo; label: string }[] = [
  { value: 80, label: 'Slow · 80 BPM' },
  { value: 95, label: '95 BPM' },
  { value: 100, label: '100 BPM' },
  { value: 110, label: 'Normal · 110 BPM' },
  { value: 115, label: '115 BPM' },
  { value: 145, label: 'Fast · 145 BPM' },
]

const PRESET_MELODIES: PresetMelody[] = [
  DEFAULT_PRESET,
  {
    name: 'Luminary (Joel Sunny)',
    key: 'G',
    octave: 0,
    tempo: 135,
    notes: [
      'LA, TI, DO RE / MI - - - /',
      'MI FA MI RE / DO TI, LA, - /',
      'LA, TI, DO RE / MI - - - /',
      'MI SOH FA MI / RE DO TI, - /',
      '',
      'LA, TI, DO RE / MI - - - /',
      'MI LA SOH FA / MI RE DO - /',
      'TI, DO RE MI / RE DO TI, LA, /',
      'LA, - - - / LA, - - -',
    ].join('\n'),
  },
  {
    name: 'Experience (Ludovico Einaudi)',
    key: 'G',
    octave: 0,
    tempo: 92,
    notes: [
      'MI - RE - DO - TI, - / MI - RE - DO - TI, - /',
      'MI - RE - DO - TI, - / MI - RE - DO - TI, - /',
      'SOH - FA - MI - RE - / SOH - FA - MI - RE - /',
      'FA - MI - RE - DO - / FA - MI - RE - DO - /',
      '',
      'MI - DO - LA, - DO - / MI - DO - LA, - DO - /',
      'MI - DO - LA, - DO - / MI - DO - LA, - DO - /',
      'SOH - MI - DO - MI - / SOH - MI - DO - MI - /',
      'FA - RE - TI, - RE - / FA - RE - TI, - RE - /',
      '',
      "MI' - RE' DO' TI / LA - - - /",
      "MI' - RE' DO' TI / DO' - - - /",
      "MI' - RE' DO' TI / SOH - - - /",
      'FA - MI RE / MI - - - /',
      "MI' - RE' DO' TI / LA - - - /",
      "MI' - RE' DO' TI / DO' - - - /",
      "RE' - DO' TI / LA - SOH - /",
      'LA - - - / LA - - - /',
      '',
      "LA' - SOH' FA' MI' / RE' - DO' - /",
      "MI' - RE' DO' TI / DO' - - - /",
      "LA' - SOH' FA' MI' / SOH' - FA' - /",
      "MI' - RE' DO' / RE' - - - /",
      "LA' - SOH' FA' MI' / RE' - DO' - /",
      "MI' - RE' DO' TI / DO' - - - /",
      "RE' - DO' TI / LA - SOH - /",
      'LA - - - / LA - - -',
    ].join('\n'),
  },
  {
    name: 'When I Close My Eyes (Tom Odell)',
    key: 'C',
    octave: 0,
    tempo: 150,
    notes: [
      '. MI RE DO / DO - - - /',
      '. MI RE DO / RE - - - /',
      '. SOH FA MI / RE - DO - /',
      'RE - - - / RE - - - /',
      '. MI RE DO / DO - - - /',
      '. MI RE DO / RE - - - /',
      '. SOH FA MI / RE - DO - /',
      'DO - - - / DO - - - /',
      '',
      '. LA SOH FA / MI - RE DO /',
      'MI - RE DO / RE - - - /',
      '. LA SOH FA / MI - RE DO /',
      'MI - RE DO / RE - - - /',
      ". DO' TI LA / SOH - FA MI /",
      'LA - SOH FA / MI - RE DO /',
      '. SOH MI RE / DO - - - /',
      'DO - - - / DO - - - /',
      '',
      ". DO' TI LA / SOH - - - /",
      ". DO' TI LA / SOH - - - /",
      ". RE' DO' TI / LA - SOH - /",
      'LA - - - / LA - - - /',
      '. LA SOH FA / MI - RE DO /',
      'MI - RE DO / RE - - - /',
      '. SOH MI RE / DO - - - /',
      'DO - - - / DO - - -',
    ].join('\n'),
  },
  {
    name: 'Another Love (Tom Odell)',
    key: 'G',
    octave: 0,
    tempo: 123,
    notes: [
      "MI' - TI - / MI' - TI - /",
      "RE' - TI - / RE' - TI - /",
      "DO' - LA - / DO' - LA - /",
      'TI - SOH - / TI - SOH - /',
      '',
      '. TI, DO RE / MI - RE DO /',
      'TI, - - - / . TI, DO RE /',
      'MI - RE DO / RE - - - /',
      '. RE MI FA / SOH - FA MI /',
      'RE - DO - / . DO RE MI /',
      'FA - MI RE / MI - - - /',
      '',
      '. SOH SOH SOH / SOH - FA MI /',
      'FA - - - / . SOH SOH SOH /',
      'SOH - FA MI / MI - - - /',
      '. LA LA LA / LA - SOH FA /',
      'SOH - - - / . SOH SOH SOH /',
      'FA - MI RE / MI - - - /',
      '',
      "MI' - MI' MI' / MI' RE' DO' TI /",
      "DO' - - - / . DO' RE' MI' /",
      "MI' - MI' MI' / MI' RE' DO' TI /",
      "DO' - TI LA / . LA TI DO' /",
      "DO' - DO' DO' / DO' TI LA SOH /",
      'LA - - - / . SOH LA TI /',
      'TI - TI TI / TI LA SOH LA /',
      'LA - - - / LA - - -',
    ].join('\n'),
  },
  {
    name: "When It's Cold I'd Like to Die (Moby)",
    key: 'C',
    octave: 0,
    tempo: 70,
    notes: [
      '. MI MI RE / DO - LA, - /',
      'LA, - - - / . MI MI RE /',
      'DO - RE - / RE - - - /',
      '. SOH SOH FA / MI - RE DO /',
      'LA, - - - / . DO DO TI, /',
      'LA, - SOH, - / LA, - - - /',
      '',
      '. LA LA SOH / FA - MI - /',
      'RE - DO - / LA, - - - /',
      '. LA LA SOH / FA - MI - /',
      'SOH - - - / SOH - - - /',
      ". DO' DO' TI / LA - SOH - /",
      'FA - MI - / RE - DO - /',
      '. MI RE DO / TI, - LA, - /',
      'LA, - - - / LA, - - - /',
      '',
      '. LA LA SOH / FA - MI - /',
      'SOH - - - / SOH - - - /',
      '. LA LA SOH / FA - MI - /',
      'RE - DO - / LA, - - - /',
      ". DO' DO' TI / LA - SOH - /",
      'FA - MI - / RE - DO - /',
      '. MI RE DO / TI, - LA, - /',
      'LA, - - - / LA, - - -',
    ].join('\n'),
  },
]

function parseTokens(value: string, includePhraseBreaths: boolean): ReaderToken[] {
  const parts =
    value.match(
      /(?:\r?\n[ \t]*){2,}|\r\n|\r|\n|\bkey(?:\s+of)?\s*:?\s*(?:c|e[♭b]|f|g|b[♭b])(?=$|[\s,;])|\b(?:bpm|tempo)\s*:\s*\d{2,3}\b|@\d{2,3}|[A-Za-z]+(?:_[A-Za-z]+)?[',]*|[-~]+|[._|/]+|[()+]|\d+|[^\sA-Za-z0-9()+\-~_.,|/]+|\s+/gi,
    ) ?? []
  let hasSeenNote = false

  return parts.flatMap((text): ReaderToken[] => {
    if (/^(?:\r?\n[ \t]*){2,}$/.test(text)) {
      return hasSeenNote
        ? [{ text: 'BREAK', kind: 'break', durationBeats: 2 }]
        : []
    }
    if (/^\r\n$|^\r$|^\n$/.test(text)) {
      return includePhraseBreaths && hasSeenNote
        ? [{ text: 'BREATH', kind: 'breath', durationBeats: 0.5 }]
        : []
    }
    if (/^\s+$/.test(text)) return []
    if (/^[-~]+$/.test(text)) return [{ text, kind: 'hold' }]
    if (/^[._]+$/.test(text)) {
      return [...text].map((marker) => ({ text: marker, kind: 'rest' }))
    }
    if (/^[|/]+$/.test(text)) {
      return [...text].map((marker) => ({
        text: marker,
        kind: 'break',
        durationBeats: 0.5,
      }))
    }
    if (text === '(') return [{ text, kind: 'groupStart' }]
    if (text === ')') return [{ text, kind: 'groupEnd' }]
    if (text === '+') return [{ text, kind: 'fastJoin' }]

    if (/^key\b/i.test(text)) {
      const key = getKeyFromToken(text)
      return key ? [{ text, kind: 'keyHeader', key }] : [{ text, kind: 'extra' }]
    }
    if (/^(?:bpm|tempo)\s*:/i.test(text) || /^@\d/i.test(text)) {
      const bpm = getTempoFromToken(text)
      return bpm === undefined
        ? [{ text, kind: 'extra' }]
        : [{ text, kind: 'tempo', bpm }]
    }

    const syllableMatch = text.match(/^([A-Za-z]+(?:_[A-Za-z]+)?)([',]*)$/)
    if (!syllableMatch) return [{ text, kind: 'extra' }]
    const normalized = syllableMatch[1].toUpperCase()
    const syllableName = normalized === 'SO' ? 'SOH' : normalized
    const syllable = SOLFEGE_SYLLABLES.find(
      (candidate) => candidate === syllableName,
    )
    if (!syllable) return [{ text, kind: 'extra' }]
    hasSeenNote = true

    const modifiers = syllableMatch[2]
    const octaveShift =
      [...modifiers].filter((modifier) => modifier === "'").length -
      [...modifiers].filter((modifier) => modifier === ',').length
    return [{ text, kind: 'note', syllable, octaveShift }]
  })
}

function createSequence(tokens: ReaderToken[]): SequenceStep[] {
  const sequence: SequenceStep[] = []
  let fastGroupDepth = 0
  let nextNoteIsFast = false
  let previousNoteIndex = -1

  tokens.forEach((token, tokenIndex) => {
    if (token.kind === 'groupStart') {
      fastGroupDepth += 1
      return
    }
    if (token.kind === 'groupEnd') {
      fastGroupDepth = Math.max(0, fastGroupDepth - 1)
      return
    }
    if (token.kind === 'fastJoin') {
      if (previousNoteIndex >= 0) {
        sequence[previousNoteIndex].durationBeats = Math.min(
          sequence[previousNoteIndex].durationBeats,
          0.5,
        )
      }
      nextNoteIsFast = true
      return
    }
    if (token.kind === 'tempo' && token.bpm !== undefined) {
      sequence.push({
        kind: 'tempo',
        bpm: token.bpm,
        tokenIndex,
        durationBeats: 0,
      })
      return
    }
    if (token.kind === 'note' && token.syllable) {
      sequence.push({
        kind: 'note',
        syllable: token.syllable,
        octaveShift: token.octaveShift ?? 0,
        tokenIndex,
        durationBeats: fastGroupDepth > 0 || nextNoteIsFast ? 0.5 : 1,
      })
      previousNoteIndex = sequence.length - 1
      nextNoteIsFast = false
      return
    }
    if (token.kind === 'hold') {
      if (previousNoteIndex >= 0) {
        sequence[previousNoteIndex].durationBeats += token.text.length
      }
      return
    }
    if (token.kind === 'rest') {
      sequence.push({ kind: 'rest', tokenIndex, durationBeats: 1 })
      return
    }
    if (token.kind === 'breath') {
      sequence.push({
        kind: 'breath',
        tokenIndex,
        durationBeats: token.durationBeats ?? 0.5,
      })
      return
    }
    if (token.kind === 'break') {
      sequence.push({
        kind: 'break',
        tokenIndex,
        durationBeats: token.durationBeats ?? 0.5,
      })
    }
  })

  return sequence
}

export function NotesReader({
  value,
  activeKey,
  octave,
  tempo,
  activeTokenIndex,
  isPlaying,
  isManualActive,
  manualStepNumber,
  naturalPhraseBreaths,
  isLooping,
  backingPadEnabled,
  isRecording,
  isRecordingStarting,
  isExporting,
  onChange,
  onPlay,
  onPlaySequence,
  onStep,
  onStop,
  onTempoChange,
  onLoopChange,
  onBackingPadChange,
  onDetectedKeyChange,
  onDetectedTempoChange,
  onNaturalPhraseBreathsChange,
  onPresetSelect,
  onSequenceChange,
  onCopyShareLink,
  onToggleRecording,
}: NotesReaderProps) {
  const activeChipRef = useRef<HTMLButtonElement | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const copyTimer = useRef<number | null>(null)
  const [shareMessage, setShareMessage] = useState('')
  const [speedScale, setSpeedScale] = useState(1)
  const tokens = useMemo(
    () => parseTokens(value, naturalPhraseBreaths),
    [naturalPhraseBreaths, value],
  )
  const sequence = useMemo(() => createSequence(tokens), [tokens])
  const firstNoteIndex = tokens.findIndex((token) => token.kind === 'note')
  const detectedKey = tokens.find(
    (token) => token.kind === 'keyHeader' && token.key,
  )?.key
  const detectedHeaderTempo = tokens.find(
    (token, index) =>
      token.kind === 'tempo' &&
      token.bpm !== undefined &&
      (firstNoteIndex < 0 || index < firstNoteIndex),
  )?.bpm
  const validCount = tokens.filter((token) => token.kind === 'note').length
  const extraCount = tokens.filter((token) => token.kind === 'extra').length
  const playSequence = () => onPlaySequence(sequence, tempo, speedScale)

  const insertMarker = (marker: string) => {
    const textarea = textareaRef.current
    if (!textarea) return

    const isFocused = document.activeElement === textarea
    const start = isFocused ? textarea.selectionStart : value.length
    const end = isFocused ? textarea.selectionEnd : value.length
    const needsSpacing = marker !== ',' && marker !== "'"
    const before = value.slice(0, start)
    const after = value.slice(end)
    const prefix = needsSpacing && before.length > 0 && !/\s$/.test(before) ? ' ' : ''
    const suffix = needsSpacing && after.length > 0 && !/^\s/.test(after) ? ' ' : ''
    const insertion = `${prefix}${marker}${suffix}`
    const updated = `${before}${insertion}${after}`
    const cursor = before.length + insertion.length
    onChange(updated)
    window.requestAnimationFrame(() => {
      textarea.focus()
      textarea.setSelectionRange(cursor, cursor)
    })
  }

  useEffect(() => onSequenceChange(sequence), [onSequenceChange, sequence])

  useEffect(() => {
    if (detectedKey && detectedKey !== activeKey) {
      onDetectedKeyChange(detectedKey)
    }
    if (detectedHeaderTempo !== undefined && detectedHeaderTempo !== tempo) {
      onDetectedTempoChange(detectedHeaderTempo)
    }
  }, [
    activeKey,
    detectedHeaderTempo,
    detectedKey,
    onDetectedKeyChange,
    onDetectedTempoChange,
    tempo,
  ])

  useEffect(
    () => () => {
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current)
    },
    [],
  )

  useEffect(() => {
    activeChipRef.current?.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
      behavior: 'smooth',
    })
  }, [activeTokenIndex])

  const handleInputKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      playSequence()
    }
  }

  const copyShareLink = async () => {
    try {
      await onCopyShareLink()
      setShareMessage('Copied!')
    } catch (error) {
      setShareMessage(
        error instanceof Error ? error.message : 'Could not copy share link.',
      )
    }
    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current)
    copyTimer.current = window.setTimeout(() => setShareMessage(''), 1800)
  }

  return (
    <section className="min-w-0 space-y-4" aria-labelledby="notes-reader-title">
      <label className="flex flex-col gap-2 text-sm font-semibold text-sky-100">
        <span id="notes-reader-title">Solfège sheet notes</span>
        <textarea
          ref={textareaRef}
          className="min-h-32 w-full resize-y rounded-xl border border-sky-800/80 bg-[#081b2b] p-4 font-mono text-sm leading-6 text-sky-100 shadow-inner outline-none placeholder:text-sky-500 focus:border-green-500 focus:ring-2 focus:ring-green-700/50"
          placeholder="Paste or type notes, e.g. DO RE MI FA SOH LA TI DO"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleInputKeyDown}
        />
      </label>

      <div className="flex flex-wrap items-center gap-2" aria-label="Quick-insert note syntax">
        <span className="mr-1 text-xs font-semibold text-sky-200">Quick insert</span>
        {[
          { label: '/ Break', marker: '/' },
          { label: '. Rest', marker: '.' },
          { label: '- Hold', marker: '-' },
          { label: ', Low', marker: ',' },
          { label: "' High", marker: "'" },
        ].map(({ label, marker }) => (
          <button
            key={marker}
            type="button"
            className="min-h-10 touch-manipulation rounded-full border border-sky-700 bg-[#081b2b] px-3 py-1.5 text-xs font-bold text-sky-100 transition hover:border-green-600 hover:bg-green-950/60 focus:outline-none focus:ring-2 focus:ring-green-500"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => insertMarker(marker)}
          >
            {label}
          </button>
        ))}
      </div>

      <aside className="rounded-2xl border border-sky-700/80 bg-[#081b2b] p-4 shadow-inner" aria-labelledby="rhythm-guide-title">
        <h3 id="rhythm-guide-title" className="text-sm font-bold text-sky-100">
          Rhythm &amp; Break Guide
        </h3>
        <ul className="mt-2 grid gap-x-5 gap-y-1.5 text-xs leading-relaxed text-sky-200 sm:grid-cols-2">
          <li><code className="font-bold text-green-300">/ or |</code> Bar / breath break (short pause)</li>
          <li><code className="font-bold text-green-300">Blank line</code> Phrase break (longer breath pause)</li>
          <li><code className="font-bold text-green-300">. or _</code> 1-beat silent rest</li>
          <li><code className="font-bold text-green-300">- or ~</code> Hold / sustain previous note (+1 beat per dash)</li>
          <li><code className="font-bold text-green-300">SOH, / LA,</code> Lower 1 octave</li>
          <li><code className="font-bold text-green-300">DO&apos; / MI&apos;</code> Raise 1 octave</li>
          <li className="sm:col-span-2"><code className="font-bold text-green-300">Key: G / BPM: 100 / @100</code> Auto-set key or tempo</li>
        </ul>
      </aside>

      <div className="flex flex-wrap items-end gap-3">
        <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold text-sky-200">
          Tempo
          <select
            className="max-w-full rounded-lg border border-sky-800 bg-[#081b2b] px-3 py-2 text-sm text-sky-100 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-800 disabled:opacity-60"
            value={tempo}
            disabled={isPlaying}
            onChange={(event) => {
              const selectedTempo = TEMPO_OPTIONS.find(
                (option) => option.value === Number(event.currentTarget.value),
              )
              if (selectedTempo) onTempoChange(selectedTempo.value)
            }}
          >
            {!TEMPO_OPTIONS.some((option) => option.value === tempo) && (
              <option value={tempo}>Custom · {tempo} BPM</option>
            )}
            {TEMPO_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold text-sky-200">
          Playback speed
          <select
            className="max-w-full rounded-lg border border-sky-800 bg-[#081b2b] px-3 py-2 text-sm text-sky-100 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-800 disabled:opacity-60"
            value={speedScale}
            disabled={isPlaying}
            onChange={(event) => setSpeedScale(Number(event.currentTarget.value))}
          >
            <option value={0.75}>0.75x</option>
            <option value={1}>1x</option>
            <option value={1.25}>1.25x</option>
          </select>
        </label>
        <button
          type="button"
          aria-pressed={isLooping}
          className={`min-h-11 touch-manipulation rounded-xl border px-3 py-2 text-sm font-bold transition ${
            isLooping
              ? 'border-green-700 bg-green-950/70 text-green-200'
              : 'border-sky-800 bg-[#081b2b] text-sky-200'
          }`}
          onClick={() => onLoopChange(!isLooping)}
        >
          Loop: {isLooping ? 'On' : 'Off'}
        </button>
        <button
          type="button"
          aria-pressed={backingPadEnabled}
          className={`min-h-11 touch-manipulation rounded-xl border px-3 py-2 text-sm font-bold transition ${
            backingPadEnabled
              ? 'border-green-700 bg-green-950/70 text-green-200'
              : 'border-sky-800 bg-[#081b2b] text-sky-200'
          }`}
          onClick={() => onBackingPadChange(!backingPadEnabled)}
        >
          Backing Pad: {backingPadEnabled ? 'On' : 'Off'}
        </button>

        <button
          type="button"
          aria-pressed={naturalPhraseBreaths}
          className={`min-h-11 touch-manipulation rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
            naturalPhraseBreaths
              ? 'border-green-700 bg-green-950/70 text-green-200'
              : 'border-sky-800 bg-[#081b2b] text-sky-200'
          }`}
          onClick={() => onNaturalPhraseBreathsChange(!naturalPhraseBreaths)}
        >
          Natural Phrase Breaths: {naturalPhraseBreaths ? 'On' : 'Off'}
        </button>
      </div>

      <div className="sticky bottom-[env(safe-area-inset-bottom)] z-20 -mx-1 flex flex-wrap gap-2 rounded-xl border border-sky-800/80 bg-[#0c2d48]/95 p-2 shadow-lg backdrop-blur md:static md:mx-0 md:border-0 md:bg-transparent md:p-0 md:shadow-none md:backdrop-blur-none">
        <button
          type="button"
          className="min-h-11 touch-manipulation rounded-xl bg-green-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-green-500 focus:outline-none focus:ring-2 focus:ring-green-400 focus:ring-offset-2 focus:ring-offset-[#0c2d48] disabled:cursor-not-allowed disabled:opacity-50"
          disabled={sequence.length === 0}
          onClick={playSequence}
        >
          Play Notes
        </button>
        <button
          type="button"
          className="min-h-11 touch-manipulation rounded-xl border border-green-700 bg-green-950/70 px-4 py-2.5 text-sm font-bold text-green-200 transition hover:bg-green-900 focus:outline-none focus:ring-2 focus:ring-green-500"
          disabled={sequence.length === 0}
          onClick={() => onStep(sequence)}
        >
          Step / Tap Beat
        </button>
        <button
          type="button"
          className="min-h-11 touch-manipulation rounded-xl border border-sky-800 bg-[#081b2b] px-4 py-2.5 text-sm font-bold text-sky-100 transition hover:bg-[#0e3a5d] focus:outline-none focus:ring-2 focus:ring-sky-500"
          onClick={onStop}
        >
          Stop
        </button>
        <button
          type="button"
          className="min-h-11 touch-manipulation rounded-xl border border-sky-700 bg-[#0e3a5d] px-4 py-2.5 text-sm font-bold text-sky-100 transition hover:bg-sky-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
          onClick={() => void copyShareLink()}
        >
          Copy Share Link
        </button>
        <button
          type="button"
          className={`min-h-11 touch-manipulation rounded-xl border px-4 py-2.5 text-sm font-bold transition focus:outline-none focus:ring-2 ${
            isRecording
              ? 'border-red-500 bg-red-950/70 text-red-200 focus:ring-red-400'
              : 'border-sky-700 bg-[#0e3a5d] text-sky-100 hover:bg-sky-900 focus:ring-sky-500'
          }`}
          disabled={isRecordingStarting || isExporting}
          onClick={onToggleRecording}
        >
          {isRecordingStarting
            ? 'Starting recording…'
            : isExporting
            ? 'Creating WAV…'
            : isRecording
              ? 'Stop & Download WAV'
              : 'Record WAV'}
        </button>
        {shareMessage && (
          <span className="self-center text-xs font-semibold text-green-300" role="status">
            {shareMessage}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-sky-200">
        <span>{validCount} note{validCount === 1 ? '' : 's'}</span>
        <span>{extraCount} extra token{extraCount === 1 ? '' : 's'}</span>
        <span>
          Key {activeKey.replace('b', '♭')}, octave {octave}
        </span>
        {manualStepNumber > 0 && (
          <span>
            Manual step {Math.min(manualStepNumber, sequence.length)} of{' '}
            {sequence.length}
          </span>
        )}
        {isManualActive && <span className="font-semibold text-green-300">Manual mode</span>}
        <span>Enter plays; Space steps/holds; Shift+Enter adds a line.</span>
      </div>

      <div className="flex flex-wrap gap-2" aria-label="Preset melodies">
        {PRESET_MELODIES.map((preset) => (
          <button
            key={preset.name}
            type="button"
            className="min-h-10 min-w-0 max-w-full touch-manipulation whitespace-normal break-words rounded-full border border-sky-800 bg-[#081b2b] px-3 py-2 text-left text-xs font-semibold text-sky-100 transition hover:border-green-600 hover:bg-green-950/60"
            onClick={() => onPresetSelect(preset)}
          >
            {preset.name}
          </button>
        ))}
      </div>

      {value.length > 0 && (
        <div
          className="flex min-h-14 flex-wrap items-center gap-2 rounded-xl border border-sky-800/80 bg-[#081b2b] p-3"
          aria-label="Parsed sheet notes"
          aria-live="polite"
        >
          <AnimatePresence initial={false}>
            {tokens.map((token, index) => {
              if (token.kind === 'note' && token.syllable) {
                const isActive = activeTokenIndex === index
                const noteName = getSolfègeNote(
                  activeKey,
                  token.syllable,
                  octave,
                  token.octaveShift,
                )
                const markerStart = token.text.search(/[',]/)
                const base = markerStart < 0 ? token.text : token.text.slice(0, markerStart)
                const modifiers = markerStart < 0 ? '' : token.text.slice(markerStart)
                return (
                  <m.button
                    key={`${index}-${token.text}`}
                    ref={(element) => {
                      if (isActive) activeChipRef.current = element
                    }}
                    type="button"
                    aria-current={isActive ? 'step' : undefined}
                    className={`touch-manipulation rounded-full border px-3 py-1.5 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-green-400 ${
                      isActive
                        ? 'border-green-400 bg-green-600 text-white'
                        : 'border-green-800 bg-green-950/70 text-green-100 hover:bg-green-900'
                    }`}
                    initial={{ opacity: 0, scale: 0.88, y: 5 }}
                    animate={{
                      opacity: 1,
                      scale: isActive ? 1.06 : 1,
                      y: isActive ? -2 : 0,
                      boxShadow: isActive
                        ? '0 0 0 4px rgba(34, 197, 94, 0.2), 0 5px 12px rgba(34, 197, 94, 0.18)'
                        : '0 0 0 0 rgba(34, 197, 94, 0)',
                    }}
                    exit={{ opacity: 0, scale: 0.88 }}
                    whileTap={{ scale: 0.94 }}
                    transition={{
                      type: 'spring',
                      stiffness: 440,
                      damping: 30,
                      boxShadow: { duration: 0.2 },
                    }}
                    title={`Preview ${noteName}`}
                    onClick={() =>
                      onPlay(token.syllable!, index, token.octaveShift ?? 0)
                    }
                  >
                    {base}
                    {modifiers && (
                      <span className="ml-0.5 rounded px-0.5 text-green-300">
                        {modifiers}
                      </span>
                    )}
                  </m.button>
                )
              }

              if (token.kind === 'hold') {
                return (
                  <m.span
                    key={`${index}-${token.text}`}
                    className="flex items-center gap-1.5 rounded-lg border border-green-800 bg-green-950/70 px-2.5 py-1.5 text-xs font-bold text-green-200"
                    title="HOLD: extends the previous note without re-attacking"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                  >
                    <span>HOLD</span>
                    <code>{token.text}</code>
                  </m.span>
                )
              }

              if (
                token.kind === 'rest' ||
                token.kind === 'breath' ||
                token.kind === 'break'
              ) {
                const isActive = activeTokenIndex === index
                const isRest = token.kind === 'rest'
                const label = isRest ? 'REST' : 'BREAK'
                return (
                  <m.span
                    key={`${index}-${token.text}`}
                    aria-current={isActive ? 'step' : undefined}
                    className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold ${
                      isActive
                        ? 'border-green-500 bg-green-800 text-green-50'
                        : isRest
                          ? 'border-sky-800 bg-[#081b2b] text-sky-200'
                          : 'border-sky-700 bg-[#0e3a5d] text-sky-100'
                    }`}
                    animate={{
                      scale: isActive ? 1.08 : 1,
                      boxShadow: isActive
                        ? '0 0 0 3px rgba(34, 197, 94, 0.3)'
                        : '0 0 0 0 rgba(34, 197, 94, 0)',
                    }}
                    transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                    title={
                      isRest
                        ? 'REST: one beat of silence'
                        : `BREAK: ${token.durationBeats ?? 0.5} beat breath pause`
                    }
                  >
                    <span>{label}</span>
                    <code>
                      {token.kind === 'breath'
                        ? '↵'
                        : token.kind === 'break'
                          ? token.text === 'BREAK'
                            ? '↵↵'
                            : token.text
                          : token.text}
                    </code>
                  </m.span>
                )
              }

              if (token.kind === 'keyHeader') {
                return (
                  <m.span
                    key={`${index}-${token.text}`}
                    className="rounded-lg border border-sky-700 bg-[#0e3a5d] px-2.5 py-1.5 text-xs font-bold text-sky-100"
                    title={`Detected musical key: ${token.key}`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    KEY {token.key}
                  </m.span>
                )
              }

              if (token.kind === 'tempo') {
                return (
                  <m.span
                    key={`${index}-${token.text}`}
                    className="rounded-lg border border-green-800 bg-green-950/70 px-2.5 py-1.5 text-xs font-bold text-green-200"
                    title={`Tempo marker: ${token.bpm} BPM`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    TEMPO {token.bpm}
                  </m.span>
                )
              }

              const syntax = token.kind !== 'extra'
              return (
                <m.span
                  key={`${index}-${token.text}`}
                  className={`rounded-md px-2 py-1 font-mono text-sm ${
                    syntax
                      ? 'bg-amber-950/70 font-bold text-amber-200'
                      : 'bg-sky-950/70 text-sky-400'
                  }`}
                  title={
                    token.kind === 'groupStart' || token.kind === 'groupEnd'
                      ? 'Notes inside parentheses play as half-beat notes'
                      : token.kind === 'fastJoin'
                        ? 'Plus joins the notes as half-beat notes'
                        : 'Extra text; ignored during playback'
                  }
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  {token.text}
                </m.span>
              )
            })}
          </AnimatePresence>
        </div>
      )}
      <p className="text-xs leading-relaxed text-sky-300">
        Green chips are notes; <code>,</code> lowers any syllable one octave and{' '}
        <code>&apos;</code> raises it. <code>-</code> or <code>~</code> holds a note;
        <code>.</code> and <code>/</code> rest; amber marks fast groups.
      </p>
    </section>
  )
}
