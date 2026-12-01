import { clamp } from '../character'
import type { Game } from '../game'
import type { Vec } from '../level'
import type { Solid } from '../world'
import type { Mechanic } from '.'
import { drawCountdownBar } from './ledge'

const LEDGE_SECONDS = 3
// Midge expects the ground to go on for as far as she'd walk in this long.
const EXPECTED_WALK = 1.7
const MIN_LENGTH = 1.2
const MAX_LENGTH = 4.6
// Slower than this she's barely moving, so expects nothing beyond the edge.
const MIN_SPEED = 0.6
const THICKNESS = 0.14
// The ledge starts a little behind the edge so there's no seam to trip on.
const OVERLAP = 0.4

// Augustine's expectation: walk off the edge of amber stone and a ledge forms
// ahead, in the level, as far as Midge expects to keep walking. The faster she
// goes, the further she expects the ground to go on.
export class Expectation implements Mechanic {
  private ledge: { solid: Solid; remaining: number; from: Vec; length: number } | null = null
  // Where Midge last stood on amber stone, in level coordinates, and her
  // speed across it.
  private last: { point: Vec; speed: number } | null = null

  constructor(private readonly game: Game) {}

  after(dt: number) {
    const { world } = this.game
    if (this.ledge) {
      this.ledge.remaining -= dt
      if (this.ledge.remaining <= 0) {
        world.removeSolid(this.ledge.solid)
        this.ledge = null
      }
    }

    const c = this.game.midge.character
    const ground = c.ground
    if (ground) {
      const onHope = c.state === 'standing' && world.solidOf(ground.collider)?.surface === 'hope'
      this.last = onHope ? { point: world.toLevel(ground.point), speed: c.body.linvel().x - ground.velocity.x } : null
      return
    }
    if (!this.last || this.game.status !== 'playing') return
    const { point, speed } = this.last
    this.last = null
    if (Math.abs(speed) < MIN_SPEED) return
    // A new expectation replaces the old one.
    if (this.ledge) world.removeSolid(this.ledge.solid)
    const length = clamp(Math.abs(speed) * EXPECTED_WALK, MIN_LENGTH, MAX_LENGTH)
    const dir = Math.sign(speed)
    const start = point.x - dir * OVERLAP
    const x = dir > 0 ? start : start - length - OVERLAP
    const solid = world.addBlock({ x, y: point.y - THICKNESS, w: length + OVERLAP, h: THICKNESS, surface: 'expected' })
    this.ledge = { solid, remaining: LEDGE_SECONDS, from: { x, y: point.y }, length: length + OVERLAP }
  }

  drawBehind(ctx: CanvasRenderingContext2D) {
    if (!this.ledge) return
    const { from, length, remaining } = this.ledge
    const p = this.game.world.toScreen(from)
    drawCountdownBar(ctx, p.x, p.y, length, remaining / LEDGE_SECONDS, '#ffe2b0')
  }
}
