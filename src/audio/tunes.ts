// Each level's music: chords that move on every few of Midge's steps, and the
// order the harp walks through each chord's upper notes. A chord is six notes,
// low to high: the bass alternates between the first two and the harp plays
// the other four. Each chapter keeps to one key, so its levels sound related.
export interface Tune {
  chords: number[][]
  // Indices 0–3 into a chord's upper four notes.
  harp: number[]
}

function tune(chords: string[], harp: number[]): Tune {
  return { chords: chords.map((c) => c.split(' ').map(midi)), harp }
}

const PITCH: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

// Scientific pitch notation, e.g. 'F#3', to a MIDI note number.
function midi(name: string): number {
  const m = /^([A-G])(#|b)?(\d)$/.exec(name)
  if (!m) throw new Error(`Bad note ${name}`)
  const accidental = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0
  return 12 * (Number(m[3]) + 1) + PITCH[m[1]] + accidental
}

export const tunes = {
  // Plato's cave: D Dorian, low and murky.
  cave: tune(['D2 A2 F3 A3 C4 E4', 'C2 G2 E3 G3 B3 D4', 'Bb1 F2 D3 F3 A3 C4', 'C2 G2 E3 G3 C4 D4'], [0, 1, 2, 1]),

  // Galileo's ship: G.
  followMidge: tune(['G2 D3 A3 B3 D4 G4', 'G2 F3 A3 C4 F4 A4', 'G2 E3 G3 D4 E4 G4', 'G2 D3 F3 A3 C4 F4'], [0, 1, 2, 3]),
  upYouGo: tune(['G2 D3 B3 D4 F#4 A4', 'A2 E3 C4 E4 G4 B4', 'C3 G3 B3 E4 G4 D5', 'D3 A3 C4 F#4 A4 E5'], [0, 1, 2, 3, 2, 3]),
  mindTheGap: tune(['E2 B2 G3 B3 D4 F#4', 'C2 G2 E3 G3 B3 D4', 'A2 E3 G3 C4 E4 B4', 'B1 F#2 D#3 F#3 A3 C#4'], [3, 1, 2, 0]),
  slippery: tune(['G2 D3 B3 C#4 F#4 A4', 'A2 E3 C#4 E4 G4 B4', 'E2 B2 G3 C#4 D4 F#4', 'D2 A2 F#3 C#4 E4 A4'], [0, 2, 1, 3]),
  shaft: tune(['G1 D2 Bb2 D3 F3 A3', 'Eb2 Bb2 G3 Bb3 D4 F4', 'F2 C3 A3 C4 Eb4 G4', 'C2 G2 Eb3 G3 Bb3 D4'], [1, 0, 3, 2]),
  upsideDown: tune(['D2 A2 F#3 A3 C4 E4', 'C2 G2 E3 G3 B3 D4', 'B1 F#2 D3 G3 B3 D4', 'A1 E2 C3 E3 G3 B3'], [3, 2, 1, 0]),
  thorns: tune(['G2 D3 Ab3 C4 D4 G4', 'F2 C3 Ab3 C4 Eb4 G4', 'Eb2 Bb2 G3 Bb3 D4 F4', 'D2 Ab2 F3 Ab3 C4 F4'], [0, 1, 0, 2, 3, 2]),
  gadfly: tune(['G2 D3 B3 D4 F4 A4', 'F2 C3 A3 C4 E4 G4', 'C3 G3 Bb3 D4 E4 G4', 'D2 A2 F3 A3 C4 E4'], [0, 2, 1, 3, 2, 0]),
  herOwnWeather: tune(['B1 F#2 D3 F#3 A3 C#4', 'G1 D2 B2 D3 F#3 A3', 'D2 A2 F#3 A3 C#4 E4', 'A1 E2 C#3 E3 G3 B3'], [3, 2, 3, 1, 2, 0]),
  grandTour: tune(
    ['G2 D3 B3 D4 F#4 A4', 'E2 B2 G3 B3 D4 F#4', 'C2 G2 E3 B3 D4 G4', 'D2 A2 F#3 A3 C4 E4', 'G2 F3 A3 C4 F4 A4', 'G2 D3 A3 B3 D4 G4'],
    [0, 1, 2, 3],
  ),

  // Natural places: E, open and bright.
  eccentricity: tune(['E2 B2 G#3 A#3 D#4 F#4', 'F#2 C#3 A#3 C#4 E4 G#4', 'E2 B2 G#3 B3 D#4 F#4', 'C#2 G#2 E3 G#3 B3 D#4'], [0, 3, 1, 2]),
  lodestones: tune(['E2 B2 G#3 B3 D#4 F#4', 'C2 G2 E3 G3 B3 D4', 'Ab1 Eb2 C3 Eb3 G3 Bb3', 'E2 B2 G#3 B3 E4 F#4'], [0, 1, 2, 3, 1, 2]),
  copernicus: tune(['E2 B2 G#3 B3 D#4 F#4', 'A2 E3 G#3 C#4 E4 B4', 'C#2 G#2 E3 G#3 B3 D#4', 'B1 F#2 D#3 F#3 A3 C#4'], [0, 1, 2, 3, 2, 1]),
  einsteinsLift: tune(['E2 B2 F#3 B3 E4 F#4', 'D2 A2 E3 A3 D4 E4', 'C2 G2 D3 G3 C4 D4', 'D2 A2 E3 A3 D4 F#4'], [0, 2, 1, 3]),

  // To be is to be perceived: flat keys, hazy.
  esseEstPercipi: tune(['Bb1 F2 D3 F3 A3 C4', 'C2 G2 E3 G3 Bb3 D4', 'G1 D2 Bb2 D3 F3 A3', 'Eb2 Bb2 G3 Bb3 D4 F4'], [0, 1, 3, 2]),
  theLook: tune(['F2 C3 Ab3 C4 Eb4 G4', 'Db2 Ab2 F3 Ab3 C4 Eb4', 'Bb1 F2 Db3 F3 Ab3 C4', 'C2 G2 E3 G3 Bb3 Db4'], [2, 1, 2, 0, 3]),
  molyneux: tune(['D2 A2 F3 A3 C4 E4', 'Bb1 F2 D3 F3 A3 C4', 'G1 D2 Bb2 D3 F3 A3', 'A1 E2 C#3 E3 G3 Bb3'], [0, 1, 2, 1]),

  // Time: C, over pedals and suspensions.
  duration: tune(['C2 G2 E3 G3 B3 D4', 'C2 G2 F3 A3 C4 E4', 'C2 G2 F3 G3 Bb3 D4', 'C2 G2 E3 A3 D4 G4'], [0, 1, 2, 3]),
  expectation: tune(
    ['C2 G2 F3 G3 C4 D4', 'C2 G2 E3 G3 C4 D4', 'A1 E2 D3 E3 A3 B3', 'A1 E2 C3 E3 G3 B3', 'F1 C2 A2 C3 E3 G3', 'G1 D2 B2 D3 F3 A3'],
    [0, 1, 2, 3],
  ),
  blockUniverse: tune(['C2 G2 E3 G3 B3 D4', 'D2 A2 F3 A3 C4 E4', 'F2 C3 A3 C4 E4 G4', 'G2 D3 B3 D4 F4 A4'], [0, 1, 2, 3, 3, 2, 1, 0]),

  // Sisyphus: A minor, the same climb every time.
  sisyphus: tune(['A1 E2 C3 E3 G3 B3', 'F1 C2 A2 C3 E3 G3', 'G1 D2 B2 D3 F3 A3', 'E1 B1 G#2 B2 D3 F3'], [0, 1, 2, 3]),

  // The self: E flat, with two of everything.
  fission: tune(['Eb2 Bb2 G3 Bb3 D4 F4', 'C2 G2 Eb3 G3 Bb3 D4', 'Ab1 Eb2 C3 Eb3 G3 Bb3', 'Bb1 F2 D3 F3 Ab3 C4'], [0, 3, 1, 2]),
  borrowedCentre: tune(['Ab1 Eb2 C3 D3 G3 Bb3', 'Bb1 F2 D3 F3 Ab3 C4', 'Gb1 Db2 Bb2 Db3 F3 Ab3', 'Ab1 Eb2 C3 Eb3 G3 Bb3'], [1, 2, 0, 3]),
  // Two chords on the same four upper notes, neither able to win.
  buridan: tune(['Eb2 Bb2 G3 Bb3 D4 F4', 'C2 G2 G3 Bb3 D4 F4'], [0, 1, 0, 1, 2, 3]),

  // Zhuangzi's butterfly: F Lydian, a bright morning.
  butterfly: tune(['F2 C3 A3 B3 E4 G4', 'G2 D3 B3 D4 E4 A4', 'A2 E3 C4 E4 G4 B4', 'D2 A2 F3 A3 C4 E4'], [0, 1, 2, 3, 2]),
} satisfies Record<string, Tune>
