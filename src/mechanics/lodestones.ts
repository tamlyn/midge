import type { Vec, Zone } from '../level'
import type { Mechanic } from '.'

// Lodestone recesses: inside one, down is towards the lodestone.
export class Lodestones implements Mechanic {
  constructor(private readonly zones: Zone[]) {}

  gravityAt(at: Vec): Vec | null {
    const zone = this.zones.find((z) => at.x > z.x && at.x < z.x + z.w && at.y > z.y && at.y < z.y + z.h)
    return zone ? zone.down : null
  }
}
