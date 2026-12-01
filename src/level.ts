import type { Tune } from './audio/tunes'

export interface Vec {
  x: number
  y: number
}

// Friction decides how steep a tilt the character can stand on before its feet
// slip: the slope's tangent at which they let go.
export const SURFACES = {
  ground: { friction: 1.25, color: '#263c46', edge: '#d7c79e' },
  memory: { friction: 1.25, color: '#599e94', edge: '#b8ffe2' },
  hope: { friction: 1.25, color: '#b07a45', edge: '#ffd49a' },
  expected: { friction: 1.25, color: 'rgba(255,200,130,0.35)', edge: '#ffe2b0' },
  // What's left of Midge after an attempt that didn't make it.
  remains: { friction: 1.25, color: '#8d8a80', edge: '#cfc9b8' },
  ice: { friction: 0.2, color: '#a8d4e6', edge: '#dcffff' },
  thorns: { friction: 1.25, color: '#3a4a33', edge: '#9fb57a' },
  // Solid only while fully on screen.
  percept: { friction: 1.25, color: '#7a6b9e', edge: '#e0d4ff' },
  lodestone: { friction: 1.25, color: '#4c3f5c', edge: '#c9a6e8' },
}

export type Surface = keyof typeof SURFACES

// Axis-aligned, positioned by its bottom-left corner.
export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export interface Block extends Rect {
  // Difference in top height from the left edge to the right edge.
  rise?: number
  surface?: Surface
}

// A round sun-stone. Within `field` metres of its centre, down points at it.
export interface Disc {
  x: number
  y: number
  r: number
  field: number
}

// A region with its own down, fixed to the level, e.g. a lodestone recess.
export interface Zone extends Rect {
  down: Vec
}

export interface Keyframe {
  t: number
  x: number
  y: number
}

// A block that moves along a track of offsets over time, interpolated linearly
// and held at the ends. With a period, time wraps.
export interface Mover {
  block: Block
  track: Keyframe[]
  period?: number
}

// A watcher's gaze, in degrees anticlockwise from facing right.
export interface Watcher {
  x: number
  y: number
  facing: number
  sweep: number
  period: number
  range: number
  spread: number
}

export interface Bell {
  x: number
  y: number
  // Index of a mover the bell hangs from, so it moves with it.
  on?: number
  // Seconds it rings once touched. Without it, it rings until Midge touches
  // it or another bell in its group.
  ring?: number
  group?: number
}

// A rain cloud in the screen's frame, drifting towards Midge.
export interface Cloud {
  y: number
  width: number
  speed: number
}

// Ideas that aren't implied by a level's other data.
export type Rule = 'cave' | 'flee' | 'freefall' | 'memory' | 'expectation' | 'dark' | 'time' | 'recurrence' | 'waking'

// A control a level can ignore, to rule out a way round its idea. Ignoring
// vertical pans, flicks and tilts together rules out jumping.
export type Control = 'verticalPan' | 'flick' | 'tilt'

export type Sky = 'day' | 'dusk' | 'night' | 'storm' | 'dawn' | 'cosmos' | 'lift'

export interface Level {
  name: string
  chapter: string
  tune: Tune
  quote?: { text: string; by: string }
  hint: string
  rule?: Rule
  ignores?: Control[]
  sky?: Sky
  spawn: Vec
  // Every Midge must stand by a flag of her own.
  flags: Vec[]
  blocks: Block[]
  discs?: Disc[]
  zones?: Zone[]
  movers?: Mover[]
  watchers?: Watcher[]
  bells?: Bell[]
  gadflies?: Vec[]
  cloud?: Cloud
  // Stepping on the pad makes a second Midge at the receiver.
  transporter?: { pad: Vec; receiver: Vec }
  // Where the cave opens into daylight, for the cave rule.
  caveMouth?: number
  // How far time can be dragged, for the time rule.
  duration?: number
  // Shown instead of "Done" on finishing.
  outro?: string
}
