# Web-Sax

### Curiosity got the best of me

Web-Sax is an interactive, browser-based virtual saxophone and movable-do solfège sequencer. Play notes live, write a melody with a compact rhythm notation, then practice it at your own pace. The responsive studio interface is built with React, TypeScript, Vite, Tailwind CSS, and Tone.js.

## Features

### Dual-layer audio engine

- Choose among four voices: **Alto Sax**, **Tenor Sax**, **Warm Reed Synth**, and **Grand Keys**.
- Alto and tenor use saxophone samples when available, with an automatic synth fallback while samples load or if they fail.
- Shape the sound with an adjustable, real-time vibrato control and follow activity in the live soundwave visualizer.
- Enable the optional **Backing Pad** for a quiet, key-aware root drone one octave below the lead during sequence playback. It is included in WAV recordings.
- Audio is released on Stop, note-sheet edits, key or octave changes, and window or tab blur.

### Solfège sequencer and rhythm notation

- Enter movable-do solfège notes, then play the full sequence or step through it for practice.
- Set key and tempo in the sheet, shape note lengths and rests, and use octave modifiers for a wider range.
- Use the **Loop** toggle and playback speed controls (**0.75x**, **1x**, and **1.25x**) to practice a phrase your way.
- Insert common notation at the editor cursor with the quick-insert syntax buttons.
- Start with one of six demo arrangements: *Arise, O Compatriots*; *Luminary (Joel Sunny)*; *Experience (Ludovico Einaudi)*; *When I Close My Eyes (Tom Odell)*; *Another Love (Tom Odell)*; and *When It's Cold I'd Like to Die (Moby)*.

### Sharing, recording, and responsive controls

- Copy a shareable URL containing the current notes, key, octave, tempo, and voice. Open a shared URL to hydrate those settings.
- Record the audio output and export it as a client-generated `.wav` file.
- Play notes from the on-screen pads or use the **A–K** keyboard layout. Hold **Space** to step and sustain a manual note.
- Use the dark, mobile-friendly interface with touch-ready controls and reduced-motion support.

## Solfège notation quick reference

The built-in parser reads notation directly from the notes sheet; no separate parser package is required.

| Sheet syntax | Meaning | Example |
| --- | --- | --- |
| `DO RE MI FA SOH LA TI` | Movable-do scale syllables (`SO` is also accepted for `SOH`) | `DO RE MI` |
| `,` after a syllable | Lower that note by one octave | `SOH,` |
| `'` after a syllable | Raise that note by one octave | `DO'` |
| `-` or `~` | Sustain the previous note for one additional beat per marker | `MI - -` |
| `.` or `_` | One beat of silence | `DO . RE` |
| `/` or <code>&#124;</code> | Short bar or breath pause | `DO RE / MI` |
| Blank line | Longer phrase break | Separate phrases with an empty line |
| `Key: <key>` | Set the musical key (`C`, `F`, `G`, `Eb`, or `Bb`) | `Key: G` |
| `BPM: <number>` or `Tempo: <number>` | Set the tempo in BPM (40–240) | `BPM: 100` |
| `@<number>` | Change tempo inline during playback | `DO RE @120 MI` |

Octave modifiers attach directly to a syllable. Repeating a modifier shifts by another octave. Headers and modifiers can be combined with rests, holds, and breaks in the same sheet.

## Tech stack

- **React** and **TypeScript** for the interactive UI and application logic
- **Vite** for development and production builds
- **Tailwind CSS** for responsive styling
- **Tone.js** for sampled and synthesized voices, shared audio effects, waveform analysis, and recording
- **Framer Motion** for interface animation
- **Oxlint** for lint checks

## Project structure

```text
src/
├── App.tsx                     # App state, playback orchestration, persistence, and layout
├── audio/
│   └── saxAudio.ts             # Tone.js voices, effects, backing pad, analysis, and WAV export
├── components/
│   ├── defaultPreset.ts        # Initial Arise preset shared with app defaults
│   ├── KeySelector.tsx         # Key, octave, and voice controls
│   ├── NotesReader.tsx         # Notation parser, demo library, and sequencer controls
│   └── SaxPad.tsx              # Touch and pointer instrument pads
├── constants/
│   └── music.ts                # Solfège intervals, musical keys, and pitch conversion
└── hooks/
    ├── useKeyboardControls.ts  # A–K keyboard note mapping
    └── useSaxAudio.ts          # React interface to the shared audio engine
```

## Run locally

```sh
npm install
npm run dev
npm run build
npm run lint
```
