import { upFrom } from '../character'
import type { Game, Midge } from '../game'
import { dot } from '../vec'
import type { Mechanic } from '.'

// Landing on thorns faster than this, relative to them, pricks Midge.
const SAFE_SPEED = 4
// Lying this close to thorns pricks her too.
const LYING_CLEARANCE = 0.45

// Hazards that hurt by relative speed: a slow landing on thorns is fine, a
// hard one isn't. Moving the thorns down with a falling Midge softens it.
export class Thorns implements Mechanic {
  private readonly wasOnThorns = new Map<Midge, boolean>()

  constructor(private readonly game: Game) {}

  after() {
    const { world } = this.game
    for (const m of this.game.midges) {
      const c = m.character
      const ground = c.ground
      const onThorns = !!ground && world.solidOf(ground.collider)?.surface === 'thorns'
      const landed = onThorns && !this.wasOnThorns.get(m)
      this.wasOnThorns.set(m, onThorns)
      if (!onThorns || this.game.status !== 'playing') continue
      const up = upFrom(m.gravity)
      const v = c.body.linvel()
      const impact = -dot({ x: v.x - ground.velocity.x, y: v.y - ground.velocity.y }, up)
      const p = c.position
      const lying = c.state === 'down' && dot({ x: p.x - ground.point.x, y: p.y - ground.point.y }, up) < LYING_CLEARANCE
      if ((landed && impact > SAFE_SPEED) || lying) this.game.fail(m)
    }
  }
}
