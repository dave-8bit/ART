import { useCallback, useEffect, useRef, useState } from 'react'
import {
  LazyMotion,
  MotionConfig,
  domAnimation,
  m,
} from 'framer-motion'
import { KeySelector } from './components/KeySelector'
import { DEFAULT_PRESET } from './components/defaultPreset'
import {
  NotesReader,
  type PlaybackTempo,
  type PresetMelody,
  type SequenceStep,
} from './components/NotesReader'
import { SaxPad } from './components/SaxPad'
import {
  getSolfègeNote,
  MUSICAL_KEYS,
  SAX_VOICES,
  SOLFEGE_SYLLABLES,
  type MusicalKey,
  type SaxVoice,
  type SolfegeSyllable,
} from './constants/music'
import { useKeyboardControls } from './hooks/useKeyboardControls'
import { useSaxAudio } from './hooks/useSaxAudio'

const KEYBOARD_SHORTCUTS = ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K']
const SETTINGS_STORAGE_KEY = 'web-sax-settings'

interface SavedSettings {
  activeKey: MusicalKey
  octaveOffset: number
  tempo: PlaybackTempo
  naturalPhraseBreaths: boolean
  sheetNotes: string
  voice: SaxVoice
}

interface SettingsLoadResult {
  settings: SavedSettings
  warning: string | null
}

const DEFAULT_SETTINGS: SavedSettings = {
  activeKey: DEFAULT_PRESET.key,
  octaveOffset: DEFAULT_PRESET.octave,
  tempo: DEFAULT_PRESET.tempo,
  naturalPhraseBreaths: true,
  sheetNotes: DEFAULT_PRESET.notes,
  voice: 'alto',
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isMusicalKey(value: unknown): value is MusicalKey {
  return MUSICAL_KEYS.some((key) => key === value)
}

function isPlaybackTempo(value: unknown): value is PlaybackTempo {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 40 &&
    value <= 240
  )
}

function loadSavedSettings(): SettingsLoadResult {
  let settings = DEFAULT_SETTINGS
  let warning: string | null = null
  if (typeof window === 'undefined') {
    return { settings: DEFAULT_SETTINGS, warning: null }
  }

  try {
    const serialized = window.localStorage.getItem(SETTINGS_STORAGE_KEY)
    if (serialized) {
      const stored: unknown = JSON.parse(serialized)
      if (!isRecord(stored)) throw new Error('Stored settings are not an object.')

      settings = {
        activeKey: isMusicalKey(stored.activeKey)
          ? stored.activeKey
          : DEFAULT_SETTINGS.activeKey,
        octaveOffset:
          stored.octaveOffset === -1 ||
          stored.octaveOffset === 0 ||
          stored.octaveOffset === 1
            ? stored.octaveOffset
            : DEFAULT_SETTINGS.octaveOffset,
        tempo: isPlaybackTempo(stored.tempo)
          ? stored.tempo
          : DEFAULT_SETTINGS.tempo,
        naturalPhraseBreaths:
          typeof stored.naturalPhraseBreaths === 'boolean'
            ? stored.naturalPhraseBreaths
            : DEFAULT_SETTINGS.naturalPhraseBreaths,
        sheetNotes:
          typeof stored.sheetNotes === 'string'
            ? stored.sheetNotes
            : DEFAULT_SETTINGS.sheetNotes,
        voice:
          SAX_VOICES.find((voice) => voice === stored.voice) ??
          DEFAULT_SETTINGS.voice,
      }
    }
  } catch {
    warning = 'Saved settings could not be read; default settings are active.'
  }

  const params = new URLSearchParams(window.location.search)
  const queryKey = params.get('key')
  const queryOctave = Number(params.get('oct'))
  const queryTempo = Number(params.get('bpm'))
  const queryVoice = params.get('voice')
  settings = {
    ...settings,
    activeKey: isMusicalKey(queryKey) ? queryKey : settings.activeKey,
    octaveOffset:
      params.has('oct') &&
      (queryOctave === -1 || queryOctave === 0 || queryOctave === 1)
        ? queryOctave
        : settings.octaveOffset,
    tempo:
      params.has('bpm') && isPlaybackTempo(queryTempo)
        ? queryTempo
        : settings.tempo,
    sheetNotes: params.has('notes')
      ? (params.get('notes') ?? '')
      : settings.sheetNotes,
    voice: SAX_VOICES.find((voice) => voice === queryVoice) ?? settings.voice,
  }
  return { settings, warning }
}

interface AudioWaveformProps {
  active: boolean
  readWaveform: () => Float32Array
}

function AudioWaveform({ active, readWaveform }: AudioWaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return

    let animationFrame = 0
    const renderFrame = () => {
      const width = canvas.clientWidth
      const height = canvas.clientHeight
      if (width === 0 || height === 0) return

      const pixelRatio = window.devicePixelRatio || 1
      const pixelWidth = Math.round(width * pixelRatio)
      const pixelHeight = Math.round(height * pixelRatio)
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth
        canvas.height = pixelHeight
      }

      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
      context.fillStyle = '#081b2b'
      context.fillRect(0, 0, width, height)
      context.beginPath()

      const waveform = active ? readWaveform() : new Float32Array(64)
      const middle = height / 2
      waveform.forEach((sample, index) => {
        const x = (index / Math.max(1, waveform.length - 1)) * width
        const y = middle - sample * height * 0.42
        if (index === 0) context.moveTo(x, y)
        else context.lineTo(x, y)
      })

      context.lineWidth = 2
      context.lineCap = 'round'
      context.lineJoin = 'round'
      context.strokeStyle = '#22c55e'
      context.shadowColor = 'rgba(34, 197, 94, 0.65)'
      context.shadowBlur = active ? 9 : 0
      context.stroke()
      context.shadowBlur = 0

      if (active) animationFrame = window.requestAnimationFrame(renderFrame)
    }

    renderFrame()
    return () => window.cancelAnimationFrame(animationFrame)
  }, [active, readWaveform])

  return (
    <canvas
      ref={canvasRef}
      className="h-20 w-full rounded-xl border border-sky-800 bg-[#081b2b]"
      role="img"
      aria-label={active ? 'Live saxophone audio waveform' : 'Audio waveform idle'}
    />
  )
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

function App() {
  const [loadedSettings] = useState(loadSavedSettings)
  const [activeKey, setActiveKey] = useState(loadedSettings.settings.activeKey)
  const [voice, setVoice] = useState(loadedSettings.settings.voice)
  const [octaveOffset, setOctaveOffset] = useState(
    loadedSettings.settings.octaveOffset,
  )
  const [sheetNotes, setSheetNotes] = useState(loadedSettings.settings.sheetNotes)
  const [activeNotes, setActiveNotes] = useState<Set<string>>(() => new Set())
  const [activePadSyllables, setActivePadSyllables] = useState<
    Set<SolfegeSyllable>
  >(() => new Set())
  const [tempo, setTempo] = useState<PlaybackTempo>(
    loadedSettings.settings.tempo,
  )
  const [naturalPhraseBreaths, setNaturalPhraseBreaths] = useState(
    loadedSettings.settings.naturalPhraseBreaths,
  )
  const [activeTokenIndex, setActiveTokenIndex] = useState<number | null>(null)
  const [isSequencePlaying, setIsSequencePlaying] = useState(false)
  const [isLooping, setIsLooping] = useState(false)
  const [backingPadEnabled, setBackingPadEnabled] = useState(true)
  const [isManualActive, setIsManualActive] = useState(false)
  const [manualStepNumber, setManualStepNumber] = useState(0)
  const [vibratoAmount, setVibratoAmount] = useState(0.25)
  const [playbackError, setPlaybackError] = useState<string | null>(null)
  const [isRecording, setIsRecording] = useState(false)
  const [isRecordingStarting, setIsRecordingStarting] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [storageWarning, setStorageWarning] = useState(loadedSettings.warning)
  const pressedSources = useRef(new Map<string, string>())
  const sourceSyllables = useRef(new Map<string, SolfegeSyllable>())
  const playbackTimers = useRef(new Set<number>())
  const loopPlayback = useRef(false)
  const manualSequence = useRef<SequenceStep[]>([])
  const manualSequenceIndex = useRef(0)
  const manualNoteHeld = useRef(false)
  const spaceStepActive = useRef(false)
  const {
    isLoaded,
    hasError,
    startNote,
    releaseNote,
    releaseAllNotes,
    startBackingPad,
    releaseBackingPad,
    setVibrato,
    readWaveform,
    setVoice: setAudioVoice,
    startRecording,
    stopRecordingAsWav,
  } = useSaxAudio()
  const octave = 4 + octaveOffset

  const endSource = useCallback(
    (source: string) => {
      const note = pressedSources.current.get(source)
      if (!note) return

      pressedSources.current.delete(source)
      const syllable = sourceSyllables.current.get(source)
      sourceSyllables.current.delete(source)
      const noteStillHeld = [...pressedSources.current.values()].includes(note)
      if (!noteStillHeld) {
        releaseNote(note)
        setActiveNotes((current) => {
          const next = new Set(current)
          next.delete(note)
          return next
        })
      }
      if (
        syllable &&
        ![...sourceSyllables.current.values()].includes(syllable)
      ) {
        setActivePadSyllables((current) => {
          const next = new Set(current)
          next.delete(syllable)
          return next
        })
      }
    },
    [releaseNote],
  )

  const startSource = useCallback(
    (source: string, note: string) => {
      if (pressedSources.current.get(source) === note) return
      if (pressedSources.current.has(source)) endSource(source)

      const noteAlreadyHeld = [...pressedSources.current.values()].includes(note)
      pressedSources.current.set(source, note)
      setActiveNotes((current) => new Set(current).add(note))

      if (!noteAlreadyHeld) {
        void startNote(note).catch((error: unknown) => {
          setPlaybackError(
            error instanceof Error ? error.message : 'Audio playback failed.',
          )
        })
      }
    },
    [endSource, startNote],
  )

  const releaseEverything = useCallback(() => {
    releaseAllNotes()
    pressedSources.current.clear()
    sourceSyllables.current.clear()
    manualNoteHeld.current = false
    manualSequenceIndex.current = 0
    setActiveNotes(new Set())
    setActivePadSyllables(new Set())
    setIsManualActive(false)
    setManualStepNumber(0)
  }, [releaseAllNotes])

  const clearPlaybackTimers = useCallback(() => {
    playbackTimers.current.forEach((timer) => window.clearTimeout(timer))
    playbackTimers.current.clear()
  }, [])

  const stopPlayback = useCallback(() => {
    clearPlaybackTimers()
    releaseEverything()
    spaceStepActive.current = false
    setActiveTokenIndex(null)
    setIsSequencePlaying(false)
  }, [clearPlaybackTimers, releaseEverything])

  const startSyllable = useCallback(
    (source: string, syllable: SolfegeSyllable, octaveShift = 0) => {
      const note = getSolfègeNote(activeKey, syllable, octave, octaveShift)
      setPlaybackError(null)
      startSource(source, note)
      sourceSyllables.current.set(source, syllable)
      setActivePadSyllables((current) => new Set(current).add(syllable))
    },
    [activeKey, octave, startSource],
  )

  const handleKeyboardStart = useCallback(
    (syllable: SolfegeSyllable) =>
      startSyllable(`keyboard:${syllable}`, syllable),
    [startSyllable],
  )

  const handleKeyboardEnd = useCallback(
    (syllable: SolfegeSyllable) => endSource(`keyboard:${syllable}`),
    [endSource],
  )

  useKeyboardControls({
    onNoteStart: handleKeyboardStart,
    onNoteEnd: handleKeyboardEnd,
  })

  const persistSettings = useCallback(
    (changes: Partial<SavedSettings>) => {
      try {
        window.localStorage.setItem(
          SETTINGS_STORAGE_KEY,
          JSON.stringify({
            activeKey,
            octaveOffset,
            tempo,
            naturalPhraseBreaths,
            sheetNotes,
            voice,
            ...changes,
          } satisfies SavedSettings),
        )
        setStorageWarning(null)
      } catch {
        setStorageWarning('Settings could not be saved in this browser.')
      }
    },
    [activeKey, naturalPhraseBreaths, octaveOffset, sheetNotes, tempo, voice],
  )

  useEffect(() => {
    const handleWindowBlur = () => stopPlayback()
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') stopPlayback()
    }

    window.addEventListener('blur', handleWindowBlur)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      window.removeEventListener('blur', handleWindowBlur)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      clearPlaybackTimers()
      releaseAllNotes()
    }
  }, [clearPlaybackTimers, releaseAllNotes, stopPlayback])

  useEffect(() => setVibrato(vibratoAmount), [setVibrato, vibratoAmount])
  useEffect(() => setAudioVoice(voice), [setAudioVoice, voice])

  const changeKey = (key: MusicalKey) => {
    if (key === activeKey) return
    stopPlayback()
    persistSettings({ activeKey: key })
    setActiveKey(key)
  }

  const changeOctave = (offset: number) => {
    if (offset === octaveOffset) return
    stopPlayback()
    persistSettings({ octaveOffset: offset })
    setOctaveOffset(offset)
  }

  const changeVoice = (selectedVoice: SaxVoice) => {
    if (selectedVoice === voice) return
    stopPlayback()
    setAudioVoice(selectedVoice)
    persistSettings({ voice: selectedVoice })
    setVoice(selectedVoice)
  }

  const handleNotesChange = (value: string) => {
    stopPlayback()
    persistSettings({ sheetNotes: value })
    setSheetNotes(value)
  }

  const handlePhraseBreathChange = (enabled: boolean) => {
    stopPlayback()
    persistSettings({ naturalPhraseBreaths: enabled })
    setNaturalPhraseBreaths(enabled)
  }

  const handleTempoChange = useCallback(
    (selectedTempo: PlaybackTempo) => {
      if (selectedTempo === tempo) return
      persistSettings({ tempo: selectedTempo })
      setTempo(selectedTempo)
    },
    [persistSettings, tempo],
  )

  const handleLoopChange = (enabled: boolean) => {
    loopPlayback.current = enabled
    setIsLooping(enabled)
  }

  const startBackingPadForCurrentKey = () => {
    void startBackingPad(
      getSolfègeNote(activeKey, 'DO', octave - 1),
    ).catch((error: unknown) => {
      setPlaybackError(
        error instanceof Error ? error.message : 'Backing pad playback failed.',
      )
    })
  }

  const handleBackingPadChange = (enabled: boolean) => {
    setBackingPadEnabled(enabled)
    if (!enabled) {
      releaseBackingPad()
      return
    }
    if (isSequencePlaying) startBackingPadForCurrentKey()
  }

  const schedulePlaybackTimer = (callback: () => void, delay: number) => {
    const timer = window.setTimeout(() => {
      playbackTimers.current.delete(timer)
      callback()
    }, delay)
    playbackTimers.current.add(timer)
  }

  const playReaderNote = (
    syllable: SolfegeSyllable,
    tokenIndex: number,
    octaveShift: number,
  ) => {
    stopPlayback()
    setActiveTokenIndex(tokenIndex)
    startSyllable('reader', syllable, octaveShift)
    schedulePlaybackTimer(() => {
      endSource('reader')
      setActiveTokenIndex(null)
    }, 500)
  }

  const playSequence = (
    sequence: SequenceStep[],
    selectedTempo: PlaybackTempo,
    speedScale: number,
  ) => {
    stopPlayback()
    if (sequence.length === 0) return

    setIsSequencePlaying(true)
    if (backingPadEnabled) startBackingPadForCurrentKey()
    let playbackTempo = selectedTempo

    const playStep = (stepIndex: number) => {
      let nextStepIndex = stepIndex
      while (sequence[nextStepIndex]?.kind === 'tempo') {
        const tempoStep = sequence[nextStepIndex]
        if (tempoStep.bpm !== undefined) {
          playbackTempo = tempoStep.bpm
          handleTempoChange(playbackTempo)
        }
        nextStepIndex += 1
      }

      const step = sequence[nextStepIndex]
      if (!step) {
        if (
          loopPlayback.current &&
          sequence.some((sequenceStep) => sequenceStep.kind !== 'tempo')
        ) {
          playStep(0)
          return
        }
        releaseBackingPad()
        setActiveTokenIndex(null)
        setIsSequencePlaying(false)
        return
      }

      setActiveTokenIndex(step.tokenIndex)
      const source = step.kind === 'note' ? `sequence:${stepIndex}` : null
      if (source && step.syllable) {
        startSyllable(source, step.syllable, step.octaveShift ?? 0)
      }

      schedulePlaybackTimer(() => {
        if (source) endSource(source)
        playStep(nextStepIndex + 1)
      }, (60_000 / playbackTempo) * step.durationBeats / speedScale)
    }

    playStep(0)
  }

  const stepThroughNotes = useCallback(
    (sequence: SequenceStep[]) => {
      if (sequence.length === 0) return
      if (playbackTimers.current.size > 0) stopPlayback()

      if (manualNoteHeld.current) {
        endSource('manual')
        manualNoteHeld.current = false
      }

      manualSequence.current = sequence
      const stepIndex =
        manualSequenceIndex.current >= sequence.length
          ? 0
          : manualSequenceIndex.current
      const step = sequence[stepIndex]
      manualSequenceIndex.current = stepIndex + 1
      setManualStepNumber(stepIndex + 1)
      setActiveTokenIndex(step.tokenIndex)
      setIsManualActive(true)

      if (step.kind === 'tempo' && step.bpm !== undefined) {
        handleTempoChange(step.bpm)
      }
      if (step.kind === 'note' && step.syllable) {
        startSyllable('manual', step.syllable, step.octaveShift ?? 0)
        manualNoteHeld.current = true
      }
    },
    [endSource, handleTempoChange, startSyllable, stopPlayback],
  )

  const releaseManualNote = useCallback(() => {
    if (manualNoteHeld.current) {
      endSource('manual')
      manualNoteHeld.current = false
    }
    setIsManualActive(false)
  }, [endSource])

  useEffect(() => {
    const handleSpaceDown = (event: KeyboardEvent) => {
      if (
        event.code !== 'Space' ||
        event.repeat ||
        manualSequence.current.length === 0 ||
        isEditableTarget(event.target)
      ) {
        return
      }
      event.preventDefault()
      spaceStepActive.current = true
      stepThroughNotes(manualSequence.current)
    }
    const handleSpaceUp = (event: KeyboardEvent) => {
      if (event.code === 'Space' && spaceStepActive.current) {
        spaceStepActive.current = false
        releaseManualNote()
      }
    }

    window.addEventListener('keydown', handleSpaceDown)
    window.addEventListener('keyup', handleSpaceUp)
    return () => {
      window.removeEventListener('keydown', handleSpaceDown)
      window.removeEventListener('keyup', handleSpaceUp)
    }
  }, [releaseManualNote, stepThroughNotes])

  const updateManualSequence = useCallback((sequence: SequenceStep[]) => {
    manualSequence.current = sequence
    manualSequenceIndex.current = 0
    setManualStepNumber(0)
  }, [])

  const handlePresetSelect = (preset: PresetMelody) => {
    stopPlayback()
    setActiveKey(preset.key)
    setOctaveOffset(preset.octave)
    setTempo(preset.tempo)
    setSheetNotes(preset.notes)
    persistSettings({
      activeKey: preset.key,
      octaveOffset: preset.octave,
      tempo: preset.tempo,
      sheetNotes: preset.notes,
    })
  }

  const copyShareLink = async () => {
    const url = new URL(window.location.href)
    url.searchParams.set('notes', sheetNotes)
    url.searchParams.set('key', activeKey)
    url.searchParams.set('oct', String(octaveOffset))
    url.searchParams.set('bpm', String(tempo))
    url.searchParams.set('voice', voice)
    await navigator.clipboard.writeText(url.toString())
  }

  const toggleRecording = async () => {
    setPlaybackError(null)
    if (!isRecording) {
      setIsRecordingStarting(true)
      try {
        await startRecording()
        setIsRecording(true)
      } catch (error) {
        setPlaybackError(
          error instanceof Error ? error.message : 'Audio recording failed.',
        )
      } finally {
        setIsRecordingStarting(false)
      }
      return
    }

    setIsRecording(false)
    setIsExporting(true)
    try {
      const wav = await stopRecordingAsWav()
      const downloadUrl = URL.createObjectURL(wav)
      const link = document.createElement('a')
      link.href = downloadUrl
      link.download = 'web-sax-recording.wav'
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000)
    } catch (error) {
      setIsRecording(false)
      setPlaybackError(
        error instanceof Error ? error.message : 'Audio recording failed.',
      )
    } finally {
      setIsExporting(false)
    }
  }

  const isSoundActive = activeNotes.size > 0 || isSequencePlaying
  const usesSaxSamples = voice === 'alto' || voice === 'tenor'
  const voiceStatus =
    voice === 'keys'
      ? 'Grand keys ready'
      : voice === 'reed'
        ? 'Warm reed synth ready'
        : hasError
          ? 'Warm synth fallback ready'
          : isLoaded
            ? `${voice === 'tenor' ? 'Tenor' : 'Alto'} sax samples ready`
            : 'Loading sax samples · synth fallback ready'

  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={domAnimation} strict>
        <main className="min-h-dvh overflow-x-hidden bg-[#06131f] px-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5 text-[#e0f2fe] sm:px-6 sm:pt-8">
          <div className="mx-auto max-w-screen-2xl">
            <m.header
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="overflow-hidden rounded-3xl border border-sky-800/60 bg-[#0c2d48] px-4 py-5 text-white shadow-lg sm:px-8 sm:py-8"
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            >
              <div className="flex min-w-0 flex-col justify-between gap-5 sm:flex-row sm:items-center">
                <div className="flex min-w-0 items-center gap-3 sm:gap-5">
                  <m.img
                    src="/image.jpg"
                    alt="web-sax logo"
                    className="h-14 w-14 shrink-0 rounded-2xl border-2 border-green-500 object-cover shadow-md ring-2 ring-sky-500/60 sm:h-20 sm:w-20"
                    animate={
                      isSoundActive
                        ? { scale: [1, 1.045, 1], rotate: [0, 1, -1, 0] }
                        : { scale: 1, rotate: 0 }
                    }
                    transition={
                      isSoundActive
                        ? {
                            duration: 1.8,
                            repeat: Infinity,
                            ease: 'easeInOut',
                          }
                        : { type: 'spring', stiffness: 400, damping: 28 }
                    }
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-sky-200 sm:text-sm">
                      web-sax · ART
                    </p>
                    <h1 className="mt-1 text-[clamp(1.55rem,6vw,3.4rem)] font-black leading-tight tracking-tight">
                      Curiosity got the best of me
                    </h1>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-green-700 px-3 py-1 text-xs font-bold text-green-50 shadow-sm">
                        Your pocket-sized virtual sax
                      </span>
                      <span className="text-xs text-sky-200 sm:text-sm">
                        Touch, tap, and play.
                      </span>
                    </div>
                  </div>
                </div>

                <m.div
                  className="flex w-fit max-w-full items-center gap-2 rounded-full bg-[#06131f]/75 px-3 py-2 text-xs font-semibold text-sky-100 sm:px-4 sm:text-sm"
                  role="status"
                  aria-live="polite"
                  animate={
                    isSoundActive
                      ? { scale: [1, 1.025, 1] }
                      : { scale: 1 }
                  }
                  transition={
                    isSoundActive
                      ? { duration: 1.6, repeat: Infinity, ease: 'easeInOut' }
                      : { type: 'spring', stiffness: 400, damping: 30 }
                  }
                >
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                      !usesSaxSamples || isLoaded || hasError
                        ? 'bg-green-400'
                        : 'animate-pulse bg-sky-200'
                    }`}
                  />
                  <span className="break-words">
                    {voiceStatus}
                  </span>
                </m.div>
              </div>
            </m.header>

            <div className="mt-5 grid min-w-0 gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:gap-7">
              <div className="min-w-0 space-y-5">
                <m.section
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="min-w-0 rounded-3xl border border-sky-800/60 bg-[#0c2d48] p-4 shadow-sm sm:p-6"
                  transition={{ type: 'spring', stiffness: 380, damping: 34 }}
                >
                  <h2 className="mb-4 text-lg font-bold text-sky-100">
                    Musical setup & expression
                  </h2>
                  <KeySelector
                    value={activeKey}
                    octaveOffset={octaveOffset}
                    voice={voice}
                    onChange={changeKey}
                    onOctaveChange={changeOctave}
                    onVoiceChange={changeVoice}
                  />
                  <div className="mt-5 rounded-2xl border border-sky-800 bg-[#081b2b] p-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <label
                        htmlFor="vibrato-control"
                        className="text-sm font-bold text-sky-100"
                      >
                        Pitch bend / vibrato
                      </label>
                      <span className="text-xs font-semibold text-green-300">
                        {Math.round(vibratoAmount * 100)}% shimmer
                      </span>
                    </div>
                    <input
                      id="vibrato-control"
                      className="mt-3 h-3 w-full cursor-pointer touch-manipulation accent-green-500"
                      type="range"
                      min="0"
                      max="1"
                      step="0.01"
                      value={vibratoAmount}
                      aria-label="Vibrato intensity"
                      onChange={(event) => {
                        const amount = Number(event.currentTarget.value)
                        setVibratoAmount(amount)
                        setVibrato(amount)
                      }}
                    />
                    <div className="mt-1 flex justify-between text-[11px] text-sky-300">
                      <span>Straight tone</span>
                      <span>Warm shimmer</span>
                    </div>
                  </div>
                </m.section>

                <m.section
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="min-w-0"
                  aria-labelledby="pads-title"
                  transition={{ type: 'spring', stiffness: 380, damping: 34 }}
                >
                  <div className="mb-3 flex flex-wrap items-end justify-between gap-2 px-1">
                    <div>
                      <h2
                        id="pads-title"
                        className="text-xl font-extrabold text-sky-100"
                      >
                        Solfège pads
                      </h2>
                      <p className="mt-1 text-sm text-sky-300">
                        Key {activeKey.replace('b', '♭')} · octave {octave}
                      </p>
                    </div>
                    <p className="text-xs font-medium text-sky-300">
                      A S D F G H J K
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-4">
                    {SOLFEGE_SYLLABLES.map((syllable, index) => {
                      const note = getSolfègeNote(activeKey, syllable, octave)
                      return (
                        <SaxPad
                          key={`${syllable}-${index}`}
                          syllable={syllable}
                          note={note}
                          shortcut={KEYBOARD_SHORTCUTS[index]}
                          isActive={
                            activeNotes.has(note) ||
                            activePadSyllables.has(syllable)
                          }
                          onPressStart={() =>
                            startSyllable(`pad:${index}`, syllable)
                          }
                          onPressEnd={() => endSource(`pad:${index}`)}
                        />
                      )
                    })}
                  </div>
                </m.section>
              </div>

              <div className="min-w-0 space-y-5">
                <m.section
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="min-w-0 rounded-3xl border border-sky-800/60 bg-[#0c2d48] p-4 shadow-sm sm:p-6"
                  transition={{ type: 'spring', stiffness: 380, damping: 34 }}
                  aria-labelledby="visualizer-title"
                >
                  <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                    <div>
                      <h2
                        id="visualizer-title"
                        className="text-lg font-bold text-sky-100"
                      >
                        Live soundwave
                      </h2>
                      <p className="text-xs text-sky-300">
                        {isSoundActive ? 'Listening to the instrument' : 'Ready when you are'}
                      </p>
                    </div>
                    <span className="rounded-full bg-[#0e3a5d] px-2.5 py-1 text-xs font-semibold text-sky-100">
                      {voice === 'keys'
                        ? 'Grand Keys'
                        : voice === 'reed'
                          ? 'Warm Reed'
                          : usesSaxSamples && isLoaded
                            ? 'Sampled Sax'
                            : 'Synth fallback'}
                    </span>
                  </div>
                  <AudioWaveform active={isSoundActive} readWaveform={readWaveform} />
                </m.section>

                <m.section
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="min-w-0 rounded-3xl border border-sky-800/60 bg-[#0c2d48] p-4 shadow-sm sm:p-6"
                  transition={{ type: 'spring', stiffness: 380, damping: 34 }}
                >
                  <div className="mb-4">
                    <h2 className="text-xl font-extrabold text-sky-100">
                      Play from your notes
                    </h2>
                    <p className="mt-1 text-sm text-sky-300">
                      Paste a melody, pick a preset, or step through each beat.
                    </p>
                  </div>
                  <NotesReader
                    value={sheetNotes}
                    activeKey={activeKey}
                    octave={octave}
                    tempo={tempo}
                    activeTokenIndex={activeTokenIndex}
                    isPlaying={isSequencePlaying}
                    isManualActive={isManualActive}
                    manualStepNumber={manualStepNumber}
                    naturalPhraseBreaths={naturalPhraseBreaths}
                    isLooping={isLooping}
                    backingPadEnabled={backingPadEnabled}
                    isRecording={isRecording}
                    isRecordingStarting={isRecordingStarting}
                    isExporting={isExporting}
                    onChange={handleNotesChange}
                    onPlay={playReaderNote}
                    onPlaySequence={playSequence}
                    onStep={stepThroughNotes}
                    onStop={stopPlayback}
                    onTempoChange={handleTempoChange}
                    onLoopChange={handleLoopChange}
                    onBackingPadChange={handleBackingPadChange}
                    onDetectedKeyChange={changeKey}
                    onDetectedTempoChange={handleTempoChange}
                    onNaturalPhraseBreathsChange={handlePhraseBreathChange}
                    onPresetSelect={handlePresetSelect}
                    onSequenceChange={updateManualSequence}
                    onCopyShareLink={copyShareLink}
                    onToggleRecording={() => void toggleRecording()}
                  />
                </m.section>

                <details className="group rounded-3xl border border-sky-800/60 bg-[#0c2d48] shadow-sm">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 rounded-3xl px-5 py-4 font-bold text-sky-100 marker:hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500">
                    <span>Quick sax & solfège guide</span>
                    <span className="rounded-full bg-[#081b2b] px-2.5 py-1 text-xs text-sky-200 transition group-open:rotate-180">
                     ⌄
                    </span>
                  </summary>
                  <div className="space-y-3 px-5 pb-5 text-sm text-sky-200">
                    <p>
                      <strong>Keys:</strong> A–K play DO, RE, MI, FA, SOH, LA,
                      TI, and high DO. Hold a pad or key to sustain a note.
                    </p>
                    <p>
                      <strong>Rhythm:</strong> <code>-</code> or <code>~</code>{' '}
                      holds a note; <code>/</code>, <code>.</code>, <code>|</code>,
                      and <code>_</code> rest. A comma lowers any syllable an octave;
                      parentheses and <code>+</code> make fast notes.
                    </p>
                    <p>
                      <strong>Sax transposition:</strong> E♭ is common for alto
                      sax, B♭ for tenor sax, and C for concert pitch.
                    </p>
                    <p>
                      <strong>Manual practice:</strong> Step / Tap Beat advances
                      one event. Hold Space to sound a note; release it to stop.
                    </p>
                  </div>
                </details>

                {storageWarning && (
                  <p
                    className="rounded-xl border border-amber-800 bg-amber-950/60 p-3 text-xs text-amber-200"
                    role="status"
                  >
                    {storageWarning}
                  </p>
                )}
              </div>
            </div>

            {playbackError && (
              <p
                className="mt-5 rounded-xl border border-amber-800 bg-amber-950/60 p-3 text-sm text-amber-200"
                role="alert"
              >
                Audio issue: {playbackError}
              </p>
            )}

            <footer className="px-2 py-6 text-center text-xs text-sky-400">
              Keep your keys and fingers light. Hold to sustain; let go to
              release.
            </footer>
          </div>
        </main>
      </LazyMotion>
    </MotionConfig>
  )
}

export default App
