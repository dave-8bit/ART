import { start, Synth } from 'tone'

let saxSynth: Synth | undefined

function getSaxSynth(): Synth {
  saxSynth ??= new Synth({
    oscillator: { type: 'sawtooth' },
    envelope: { attack: 0.02, decay: 0.1, sustain: 0.8, release: 0.2 },
  }).toDestination()

  return saxSynth
}

export async function startSaxNote(note: string): Promise<void> {
  await start()
  getSaxSynth().triggerAttack(note)
}

export function releaseSaxNote(): void {
  saxSynth?.triggerRelease()
}
