export interface Vec {
  x: number
  y: number
}

// Friction decides how steep a tilt the character can stand on before its feet
// slip: the slope's tangent at which they let go.
export const SURFACES = {
  ground: { friction: 1.25, colour: '#5b6b8c' },
  memory: { friction: 1.25, colour: '#599e94' },
  ice: { friction: 0.2, colour: '#a8d4e6' },
}

export type Surface = keyof typeof SURFACES

// Axis-aligned block, positioned by its bottom-left corner.
export interface Block {
  x: number
  y: number
  w: number
  h: number
  // Difference in top height from the left edge to the right edge.
  rise?: number
  surface?: Surface
}

export interface Level {
  rule?: 'flee' | 'memory'
  name: string
  blocks: Block[]
  spawn: Vec
  flag: Vec
}
