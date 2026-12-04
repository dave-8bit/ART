export const SOLFEGE_SYLLABLES = [
  'DO',
  'RE',
  'MI',
  'FA',
  'SOH',
  'LA',
  'TI',
  'DO_HIGH',
] as const

export type SolfegeSyllable = (typeof SOLFEGE_SYLLABLES)[number]

export const MUSICAL_KEYS = ['C', 'F', 'G', 'Eb', 'Bb'] as const

export type MusicalKey = (typeof MUSICAL_KEYS)[number]

export const SAX_VOICES = ['alto', 'tenor', 'reed', 'keys'] as const

export type SaxVoice = (typeof SAX_VOICES)[number]

export const SAX_VOICE_LABELS: Record<SaxVoice, string> = {
  alto: 'Alto Sax',
  tenor: 'Tenor Sax',
  reed: 'Warm Reed Synth',
  keys: 'Grand Keys',
}

export const SOLFEGE_INTERVALS: Record<SolfegeSyllable, number> = {
  DO: 0,
  RE: 2,
  MI: 4,
  FA: 5,
  SOH: 7,
  LA: 9,
  TI: 11,
  DO_HIGH: 12,
}

export const KEY_ROOT_SEMITONES: Record<MusicalKey, number> = {
  C: 0,
  F: 5,
  G: 7,
  Eb: 3,
  Bb: 10,
}

const CHROMATIC_NOTE_NAMES = [
  'C',
  'C#',
  'D',
  'D#',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'A#',
  'B',
] as const

export function getSolfègeNote(
  key: MusicalKey,
  syllable: SolfegeSyllable,
  octave = 4,
  octaveShift = 0,
): string {
  const midiNote =
    (octave + 1) * 12 +
    KEY_ROOT_SEMITONES[key] +
    SOLFEGE_INTERVALS[syllable] +
    octaveShift * 12
  const pitchClass = ((midiNote % 12) + 12) % 12
  const noteName = CHROMATIC_NOTE_NAMES[pitchClass]
  const noteOctave = Math.floor(midiNote / 12) - 1

  return `${noteName}${noteOctave}`
}
