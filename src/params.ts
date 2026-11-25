// Every tunable value is declared here; the tuning panel builds itself from
// this list. Units are metres, seconds and radians.
export type Definition =
  | { folder: string; value: number; min: number; max: number }
  | { folder: string; value: boolean }

export const definitions = {
  gravity: { folder: 'World', value: 20, min: 0, max: 60 },
  worldFriction: { folder: 'World', value: 0.9, min: 0, max: 2 },

  // How far behind the finger the world follows, in ms. Pointer events arrive
  // in bursts, so some delay is needed to interpolate a smooth path.
  panLatency: { folder: 'Pan', value: 20, min: 0, max: 100 },
  // Caps world speed so very fast swipes can't move a wall through the character
  // in a single physics step.
  maxPanSpeed: { folder: 'Pan', value: 40, min: 5, max: 200 },
  panGlide: { folder: 'Pan', value: true },
  // Exponential decay rate of glide speed, per second.
  panGlideDecay: { folder: 'Pan', value: 4, min: 0.5, max: 20 },

  characterFriction: { folder: 'Character', value: 0.5, min: 0, max: 2 },
  uprightStiffness: { folder: 'Character', value: 150, min: 0, max: 600 },
  uprightDamping: { folder: 'Character', value: 17, min: 0, max: 60 },
  uprightMaxAccel: { folder: 'Character', value: 100, min: 0, max: 300 },
  rideStiffness: { folder: 'Character', value: 350, min: 0, max: 1500 },
  rideDamping: { folder: 'Character', value: 25, min: 0, max: 100 },
  maxSlopeDegrees: { folder: 'Character', value: 50, min: 0, max: 89 },
  // Fraction of the upright torque available in mid-air.
  airUprightScale: { folder: 'Character', value: 0.3, min: 0, max: 1 },
  knockdownDegrees: { folder: 'Character', value: 70, min: 10, max: 180 },
  downDuration: { folder: 'Character', value: 0.8, min: 0, max: 3 },
  getUpDuration: { folder: 'Character', value: 0.6, min: 0.05, max: 3 },

  // Time constant for following the phone's tilt, in seconds.
  tiltSmoothing: { folder: 'Tilt', value: 0.05, min: 0, max: 0.5 },
  // In-plane gravity (m/s²) below which the phone counts as flat and the last
  // direction is kept.
  tiltFlatThreshold: { folder: 'Tilt', value: 3, min: 0, max: 9 },

  // Multiplies the phone's acceleration into the push on the character.
  flickGain: { folder: 'Flick', value: 5, min: 0, max: 20 },
  // Phone acceleration (m/s²) ignored as hand jitter.
  flickDeadZone: { folder: 'Flick', value: 3, min: 0, max: 20 },
  flickSmoothing: { folder: 'Flick', value: 0.02, min: 0, max: 0.2 },
  // Cap on the push, in m/s², so a stumble with the phone can't launch it.
  flickMaxAccel: { folder: 'Flick', value: 150, min: 0, max: 500 },

  // Seconds the character may be fully off-screen before the room restarts.
  offscreenGrace: { folder: 'Rules', value: 1, min: 0, max: 5 },

  walkSpeed: { folder: 'Walk', value: 2.5, min: 0, max: 10 },
  // How quickly the character heads for the centre: target speed per metre away.
  seekGain: { folder: 'Walk', value: 3, min: 0, max: 20 },
  // Maximum acceleration the feet can apply relative to the ground.
  grip: { folder: 'Walk', value: 25, min: 0, max: 100 },
  // Where grip pushes, from centre of mass (0) to the feet (1). Higher leans more.
  gripLean: { folder: 'Walk', value: 0.45, min: 0, max: 1 },
} satisfies Record<string, Definition>

export type Params = {
  -readonly [K in keyof typeof definitions]: (typeof definitions)[K]['value'] extends boolean
    ? boolean
    : number
}

export function defaults(): Params {
  const out: Record<string, number | boolean> = {}
  for (const [key, def] of Object.entries(definitions)) out[key] = def.value
  return out as Params
}

export const params: Params = defaults()
