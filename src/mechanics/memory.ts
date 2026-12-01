import RAPIER from '@dimforge/rapier2d-compat'
import type { Game } from '../game'
import type { Vec } from '../level'
import type { Mechanic } from '.'
import { drawCountdownBar } from './countdown'

const MEMORY_SECONDS = 4
const MEMORY_WIDTH = 2.6
// Midge has to rest this long on mint stone to remember it.
const MEMORY_CHARGE = 0.45

// Duration: resting on mint stone leaves a ledge fixed to the screen, where
// Midge remembers the ground being, for a few seconds.
export class Memory implements Mechanic {
  private memory: { point: Vec; remaining: number; collider: RAPIER.Collider } | null = null
  private charge = 0

  constructor(private readonly game: Game) {}

  after(dt: number) {
    const { physics, world } = this.game
    if (this.memory) {
      this.memory.remaining -= dt
      if (this.memory.remaining <= 0) {
        physics.removeCollider(this.memory.collider, true)
        this.memory = null
      }
      return
    }

    const c = this.game.midge.character
    const ground = c.ground
    if (!ground || !c.resting || ground.normal.y < 0.95 || world.solidOf(ground.collider)?.surface !== 'memory') {
      this.charge = 0
      return
    }
    this.charge += dt
    if (this.charge < MEMORY_CHARGE) return
    const point = { x: ground.point.x, y: ground.point.y + 0.04 }
    // Not attached to any body, so it stays put on the screen.
    const collider = physics.createCollider(
      RAPIER.ColliderDesc.cuboid(MEMORY_WIDTH / 2, 0.04).setTranslation(point.x, point.y - 0.04).setFriction(1.25),
    )
    this.memory = { point, collider, remaining: MEMORY_SECONDS }
    this.charge = 0
  }

  drawBehind(ctx: CanvasRenderingContext2D) {
    if (!this.memory) return
    const { point, remaining } = this.memory
    const left = point.x - MEMORY_WIDTH / 2
    ctx.fillStyle = 'rgba(155,245,218,0.22)'
    ctx.fillRect(left, point.y - 0.09, MEMORY_WIDTH, 0.09)
    drawCountdownBar(ctx, left, point.y, MEMORY_WIDTH, remaining / MEMORY_SECONDS, '#bcffdf')
  }
}
