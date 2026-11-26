export interface Vec {
  x: number
  y: number
}

// Friction decides how steep a tilt the character can stand on before its feet
// slip: the slope's tangent at which they let go.
export const SURFACES = {
  ground: { friction: 1.25, colour: '#5b6b8c' },
  ice: { friction: 0.2, colour: '#a8d4e6' },
}

export type Surface = keyof typeof SURFACES

// Axis-aligned block, positioned by its bottom-left corner.
export interface Block {
  x: number
  y: number
  w: number
  h: number
  surface?: Surface
}

export interface Level {
  blocks: Block[]
  spawn: Vec
  flag: Vec
}

// The main floor's top is y = 0. The character is 1.2 m tall and its spawn is
// the centre of its torso.
export const sandbox: Level = {
  spawn: { x: 0, y: 0.9 },
  flag: { x: 47, y: 11 },
  blocks: [
    { x: -11, y: -1, w: 1, h: 9 },
    { x: -10, y: -1, w: 22, h: 1 },

    // Steps small enough to walk up.
    { x: 12, y: -1, w: 5, h: 1.4 },
    { x: 17, y: -1, w: 5, h: 1.8, surface: 'ice' },

    // Gap between x = 22 and x = 25.
    { x: 25, y: -1, w: 13, h: 1.8 },

    // Too tall to step over.
    { x: 30, y: 0.8, w: 0.3, h: 1.4 },

    // Shaft entered from the left at the bottom; climb it by tilting.
    { x: 34, y: 3.2, w: 1, h: 11 },
    { x: 38, y: -1, w: 1, h: 12 },
    { x: 34, y: 14.2, w: 16, h: 1 },
    { x: 39, y: 10, w: 10, h: 1 },
  ],
}
