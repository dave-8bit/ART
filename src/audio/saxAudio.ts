import {
  Analyser,
  Filter,
  Freeverb,
  Gain,
  getContext,
  Limiter,
  MonoSynth,
  PolySynth,
  Recorder,
  Sampler,
  start,
  Synth,
  Vibrato,
} from 'tone'
import type { SaxVoice } from '../constants/music'

const SAMPLE_BASE_URL =
  'https://nbrosowsky.github.io/tonejs-instruments/samples/saxophone/'

const SAXOPHONE_SAMPLES = {
  D3: 'D3.mp3',
  F3: 'F3.mp3',
  A3: 'A3.mp3',
  C4: 'C4.mp3',
  E4: 'E4.mp3',
  G4: 'G4.mp3',
  B4: 'B4.mp3',
  D5: 'D5.mp3',
  F5: 'F5.mp3',
}

export interface SaxAudioStatus {
  isLoaded: boolean
  hasError: boolean
  error?: Error
}

let saxAudioStatus: SaxAudioStatus = {
  isLoaded: false,
  hasError: false,
}

let activeVoice: SaxVoice = 'alto'
let audioGeneration = 0
let noteStartId = 0
const pendingNoteStarts = new Map<string, number>()
const statusListeners = new Set<() => void>()

export function getSaxAudioStatus(): SaxAudioStatus {
  return saxAudioStatus
}

export function subscribeSaxAudioStatus(listener: () => void): () => void {
  statusListeners.add(listener)
  return () => statusListeners.delete(listener)
}

function updateSaxAudioStatus(status: SaxAudioStatus): void {
  saxAudioStatus = status
  statusListeners.forEach((listener) => listener())
}

function reportSampleError(error: unknown): void {
  updateSaxAudioStatus({
    isLoaded: false,
    hasError: true,
    error: error instanceof Error ? error : new Error(String(error)),
  })
}

const reverb = new Freeverb({ roomSize: 0.25, dampening: 6500, wet: 0.08 })
const vibrato = new Vibrato({ frequency: 5.2, depth: 0.16, wet: 0.075 })
const limiter = new Limiter(-3)
const saxAnalyser = new Analyser({
  type: 'waveform',
  size: 64,
  smoothing: 0.75,
  channels: 1,
})
let recorder: Recorder | undefined

const saxFilter = new Filter({
  frequency: 6500,
  type: 'lowpass',
  rolloff: -12,
  Q: 0.7,
})
const tenorResonance = new Filter({
  frequency: 520,
  type: 'peaking',
  rolloff: -12,
  Q: 0.9,
  gain: 0,
})
saxFilter.chain(tenorResonance, reverb)

const reedFilter = new Filter({
  frequency: 1800,
  type: 'lowpass',
  rolloff: -24,
  Q: 0.8,
}).connect(reverb)
const pianoFilter = new Filter({
  frequency: 9000,
  type: 'lowpass',
  rolloff: -12,
  Q: 0.5,
}).connect(reverb)
const backingPadFilter = new Filter({
  frequency: 900,
  type: 'lowpass',
  rolloff: -24,
  Q: 0.7,
}).connect(reverb)
const backingPadGain = new Gain(0.055).connect(backingPadFilter)

reverb.chain(vibrato, limiter)
limiter.connect(saxAnalyser)
saxAnalyser.toDestination()

const fallbackVoiceOptions = {
  envelope: {
    attack: 0.08,
    decay: 0.18,
    sustain: 0.68,
    release: 0.3,
  },
  filter: {
    type: 'lowpass',
    frequency: 1800,
    rolloff: -24,
    Q: 0.8,
  },
  filterEnvelope: {
    attack: 0.06,
    decay: 0.3,
    sustain: 0.2,
    release: 0.3,
    baseFrequency: 500,
    octaves: 2,
  },
} as const

function createFallbackLayer(
  oscillatorType: 'sawtooth' | 'triangle',
  gain: number,
): PolySynth<MonoSynth> {
  const layerGain = new Gain(gain).connect(reedFilter)
  return new PolySynth(MonoSynth, {
    oscillator: { type: oscillatorType },
    ...fallbackVoiceOptions,
  }).connect(layerGain)
}

const fallbackSaw = createFallbackLayer('sawtooth', 0.55)
const fallbackTriangle = createFallbackLayer('triangle', 0.35)
const pianoSynth = new PolySynth(Synth, {
  oscillator: { type: 'triangle' },
  envelope: { attack: 0.006, decay: 0.3, sustain: 0.18, release: 0.8 },
}).connect(pianoFilter)
const backingPadSynth = new PolySynth(Synth, {
  oscillator: { type: 'sine' },
  envelope: { attack: 0.45, decay: 0.35, sustain: 0.45, release: 0.55 },
}).connect(backingPadGain)

let saxSampler: Sampler | undefined
let backingPadStartId = 0
let activeBackingPad: string | null = null

try {
  saxSampler = new Sampler({
    urls: SAXOPHONE_SAMPLES,
    baseUrl: SAMPLE_BASE_URL,
    attack: 0.04,
    release: 0.3,
    onload: () => {
      updateSaxAudioStatus({ ...saxAudioStatus, isLoaded: true })
    },
    onerror: reportSampleError,
  }).connect(saxFilter)
} catch (error) {
  reportSampleError(error)
}

export async function startSaxNote(note: string): Promise<void> {
  const generation = audioGeneration
  const startId = ++noteStartId
  pendingNoteStarts.set(note, startId)
  await start()
  if (
    generation !== audioGeneration ||
    pendingNoteStarts.get(note) !== startId
  ) {
    return
  }
  pendingNoteStarts.delete(note)

  if (
    (activeVoice === 'alto' || activeVoice === 'tenor') &&
    saxAudioStatus.isLoaded &&
    saxSampler
  ) {
    saxSampler.triggerAttack(note)
  } else if (activeVoice === 'keys') {
    pianoSynth.triggerAttack(note)
  } else {
    fallbackSaw.triggerAttack(note)
    fallbackTriangle.triggerAttack(note)
  }
}

export async function startSaxBackingPad(note: string): Promise<void> {
  const startId = ++backingPadStartId
  await start()
  if (startId !== backingPadStartId) return

  if (activeBackingPad && activeBackingPad !== note) {
    backingPadSynth.triggerRelease(activeBackingPad)
  }
  activeBackingPad = note
  backingPadSynth.triggerAttack(note)
}

export function releaseSaxBackingPad(): void {
  backingPadStartId += 1
  if (activeBackingPad) backingPadSynth.triggerRelease(activeBackingPad)
  activeBackingPad = null
}

export function releaseSaxNote(note?: string): void {
  if (note === undefined) {
    releaseAllSaxNotes()
    return
  }

  pendingNoteStarts.delete(note)
  saxSampler?.triggerRelease(note)
  fallbackSaw.triggerRelease(note)
  fallbackTriangle.triggerRelease(note)
  pianoSynth.triggerRelease(note)
}

export function releaseAllSaxNotes(): void {
  audioGeneration += 1
  pendingNoteStarts.clear()
  releaseSaxBackingPad()
  saxSampler?.releaseAll()
  fallbackSaw.releaseAll()
  fallbackTriangle.releaseAll()
  pianoSynth.releaseAll()
  backingPadSynth.releaseAll()
}

export function setSaxVoice(voice: SaxVoice): void {
  if (voice === activeVoice) return

  releaseAllSaxNotes()
  activeVoice = voice
  if (voice === 'tenor') {
    saxFilter.frequency.rampTo(3400, 0.08)
    tenorResonance.gain.rampTo(2.5, 0.08)
    reedFilter.frequency.rampTo(1450, 0.08)
  } else {
    saxFilter.frequency.rampTo(6500, 0.08)
    tenorResonance.gain.rampTo(0, 0.08)
    reedFilter.frequency.rampTo(voice === 'alto' ? 1800 : 2400, 0.08)
  }
}

export function setSaxVibrato(amount: number): void {
  const intensity = Math.min(1, Math.max(0, amount))
  vibrato.wet.rampTo(intensity * 0.3, 0.08)
  vibrato.frequency.rampTo(4.5 + intensity * 2, 0.08)
}

export function getSaxWaveform(): Float32Array {
  const values = saxAnalyser.getValue()
  return Array.isArray(values) ? (values[0] ?? new Float32Array(64)) : values
}

export async function startSaxRecording(): Promise<void> {
  if (!Recorder.supported) {
    throw new Error('Audio recording is not supported by this browser.')
  }
  await start()
  if (!recorder) {
    recorder = new Recorder()
    limiter.connect(recorder)
  }
  if (recorder.state === 'started') {
    throw new Error('A saxophone recording is already in progress.')
  }
  await recorder.start()
}

function encodeAudioBufferAsWav(audioBuffer: AudioBuffer): Blob {
  const channelCount = audioBuffer.numberOfChannels
  const frameCount = audioBuffer.length
  const bytesPerSample = 2
  const blockAlign = channelCount * bytesPerSample
  const dataLength = frameCount * blockAlign
  const buffer = new ArrayBuffer(44 + dataLength)
  const view = new DataView(buffer)
  const writeText = (offset: number, text: string) => {
    for (let index = 0; index < text.length; index += 1) {
      view.setUint8(offset + index, text.charCodeAt(index))
    }
  }

  writeText(0, 'RIFF')
  view.setUint32(4, 36 + dataLength, true)
  writeText(8, 'WAVE')
  writeText(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, channelCount, true)
  view.setUint32(24, audioBuffer.sampleRate, true)
  view.setUint32(28, audioBuffer.sampleRate * blockAlign, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, bytesPerSample * 8, true)
  writeText(36, 'data')
  view.setUint32(40, dataLength, true)

  const channels = Array.from({ length: channelCount }, (_, index) =>
    audioBuffer.getChannelData(index),
  )
  let offset = 44
  for (let frame = 0; frame < frameCount; frame += 1) {
    for (let channel = 0; channel < channelCount; channel += 1) {
      const sample = Math.max(-1, Math.min(1, channels[channel][frame]))
      const pcm = sample < 0 ? sample * 0x8000 : sample * 0x7fff
      view.setInt16(offset, pcm, true)
      offset += bytesPerSample
    }
  }

  return new Blob([buffer], { type: 'audio/wav' })
}

export async function stopSaxRecordingAsWav(): Promise<Blob> {
  if (!recorder || recorder.state !== 'started') {
    throw new Error('No saxophone recording is in progress.')
  }

  const encodedRecording = await recorder.stop()
  const audioData = await encodedRecording.arrayBuffer()
  const audioBuffer = await getContext().decodeAudioData(audioData)
  return encodeAudioBufferAsWav(audioBuffer)
}
