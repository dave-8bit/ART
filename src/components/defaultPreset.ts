import type { PresetMelody } from './NotesReader'

export const DEFAULT_PRESET: PresetMelody = {
  name: 'Arise, O Compatriots',
  key: 'G',
  octave: 0,
  tempo: 100,
  notes: [
    'SOH, DO SOH, / DO MI SOH - / MI FA MI RE . RE DO -',
    '',
    'SOH, DO SOH, / DO MI SOH - / MI FA MI RE . RE DO -',
    '',
    'RE RE MI FA / RE MI FA SOH - / SOH LA SOH FA / MI RE DO -',
    '',
    'SOH, . SOH, . SOH, / MI LA RE - / RE MI FA RE / LA SOH FA MI / RE . RE DO -',
  ].join('\n'),
}
