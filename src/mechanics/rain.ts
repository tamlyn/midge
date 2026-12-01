import RAPIER from '@dimforge/rapier2d-compat'
import { TORSO_RADIUS } from '../character'
import type { Game, Midge } from '../game'
import type { Cloud } from '../level'
import { clamp } from '../vec'
import type { Mechanic } from '.'

const COLUMNS = 16
const RAIN_REACH = 20
// Soaking fills from dry to drenched in 1 / SOAK_RATE seconds, and dries more
// slowly under cover.
const SOAK_RATE = 0.45
const DRY_RATE = 0.25

// Weather in Midge's frame: a cloud fixed to the screen drifts towards her and
// rains. Panning can't take her out from under it; only the level's roofs can
// come between them. Soaked through, she sits down and won't go on.
export class Rain implements Mechanic {
  private x = 0
  private readonly soak = new Map<Midge, number>()
  // Where each column of rain stops, for drawing.
  private stops: number[] = []

  constructor(private readonly game: Game) {}

  private get cloud(): Cloud {
    return this.game.level.cloud!
  }

  after(dt: number) {
    const { physics, midges, halfExtents } = this.game
    const { y, width, speed } = this.cloud
    const target = this.game.midge.character.position.x
    this.x += clamp(target - this.x, -speed * dt, speed * dt)
    this.x = clamp(this.x, -halfExtents.x, halfExtents.x)

    const wet = new Set<number>()
    this.stops = []
    for (let i = 0; i < COLUMNS; i++) {
      const x = this.x - width / 2 + (width * (i + 0.5)) / COLUMNS
      const hit = physics.castRay(new RAPIER.Ray({ x, y: y - 0.3 }, { x: 0, y: -1 }), RAIN_REACH, true)
      this.stops.push(hit ? y - 0.3 - hit.timeOfImpact : y - 0.3 - RAIN_REACH)
      if (hit) wet.add(hit.collider.handle)
    }
    for (const m of midges) {
      const isWet = wet.has(m.character.collider.handle)
      const soak = clamp((this.soak.get(m) ?? 0) + (isWet ? SOAK_RATE : -DRY_RATE) * dt, 0, 1)
      this.soak.set(m, soak)
      if (soak >= 1) this.game.fail(m, 'sulk')
    }
  }

  drawFront(ctx: CanvasRenderingContext2D) {
    const { y, width } = this.cloud
    const t = this.game.elapsed
    ctx.strokeStyle = 'rgba(180,210,235,0.55)'
    ctx.lineWidth = 0.025
    ctx.beginPath()
    this.stops.forEach((stop, i) => {
      const x = this.x - width / 2 + (width * (i + 0.5)) / COLUMNS
      const phase = (t * 9 + i * 0.37) % 1
      for (let top = y - 0.3 - phase * 0.9; top > stop; top -= 0.9) {
        ctx.moveTo(x, top)
        ctx.lineTo(x - 0.03, Math.max(stop, top - 0.35))
      }
    })
    ctx.stroke()

    ctx.fillStyle = '#6f7b88'
    ctx.beginPath()
    for (let k = 0; k < 5; k++) {
      const cx = this.x - width / 2 + (width * (k + 0.5)) / 5
      ctx.moveTo(cx + 0.7, y + 0.2)
      ctx.arc(cx, y + 0.2 + (k % 2) * 0.2, 0.7, 0, Math.PI * 2)
    }
    ctx.fill()

    for (const m of this.game.midges) {
      const soak = this.soak.get(m) ?? 0
      if (soak <= 0) continue
      const p = m.character.position
      ctx.fillStyle = 'rgba(0,0,0,0.35)'
      ctx.fillRect(p.x - 0.4, p.y + TORSO_RADIUS + 0.45, 0.8, 0.08)
      ctx.fillStyle = '#7fb6e0'
      ctx.fillRect(p.x - 0.4, p.y + TORSO_RADIUS + 0.45, 0.8 * soak, 0.08)
    }
  }
}
