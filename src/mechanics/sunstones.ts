import type { Disc, Vec } from '../level'
import type { Mechanic } from '.'

// Copernicus: near a sun-stone, down points at its centre. Where fields
// overlap, the nearest stone wins.
export class SunStones implements Mechanic {
  constructor(private readonly discs: Disc[]) {}

  gravityAt(at: Vec): Vec | null {
    let nearest: { d: number; v: Vec } | null = null
    for (const disc of this.discs) {
      const v = { x: disc.x - at.x, y: disc.y - at.y }
      const d = Math.hypot(v.x, v.y)
      if (d < disc.field && d > 0 && (!nearest || d < nearest.d)) nearest = { d, v }
    }
    return nearest && { x: nearest.v.x / nearest.d, y: nearest.v.y / nearest.d }
  }
}
