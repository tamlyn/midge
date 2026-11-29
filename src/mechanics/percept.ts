import type { Game } from '../game'
import type { Mechanic } from '.'

// Midge's torso this close to a block keeps it from becoming solid around her.
const CLEARANCE = 0.4

// Berkeley: violet blocks are solid only while they're wholly on screen.
export class Percept implements Mechanic {
  constructor(private readonly game: Game) {}

  before() {
    const { world, halfExtents: h, midges } = this.game
    for (const solid of world.solids) {
      if (solid.surface !== 'percept' || solid.kind !== 'block') continue
      const b = solid.block
      const o = solid.body.translation()
      const x0 = b.x + o.x
      const x1 = x0 + b.w
      const y0 = b.y + o.y
      const y1 = y0 + b.h + Math.max(0, b.rise ?? 0)
      const seen = x0 >= -h.x && x1 <= h.x && y0 >= -h.y && y1 <= h.y
      if (seen === solid.collider.isEnabled()) continue
      const inside = midges.some(({ character: { position: p } }) =>
        p.x > x0 - CLEARANCE && p.x < x1 + CLEARANCE && p.y > y0 - CLEARANCE && p.y < y1 + CLEARANCE)
      if (seen && inside) continue
      solid.collider.setEnabled(seen)
    }
  }
}
