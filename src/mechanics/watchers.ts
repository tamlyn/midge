import RAPIER from '@dimforge/rapier2d-compat'
import type { Game } from '../game'
import type { Vec, Watcher } from '../level'
import type { Mechanic } from '.'

const RAYS = 40
const DEG = Math.PI / 180
// The gaze starts at the rim of the eye, clear of whatever the eye sits on.
const EYE_RADIUS = 0.45

// Sartre's look: while a watcher can see her, Midge stops being someone and
// becomes something. She goes limp and has to be carried.
export class Watchers implements Mechanic {
  private angles: number[]
  private seeing: boolean[]

  constructor(private readonly game: Game) {
    const watchers = game.level.watchers ?? []
    this.angles = watchers.map((w) => w.facing * DEG)
    this.seeing = watchers.map(() => false)
  }

  private get watchers(): Watcher[] {
    return this.game.level.watchers ?? []
  }

  before() {
    const { world, midges, elapsed } = this.game
    this.watchers.forEach((w, i) => {
      const angle = (w.facing + w.sweep * Math.sin((2 * Math.PI * elapsed) / w.period)) * DEG
      this.angles[i] = angle
      const eye = world.toScreen(w)
      this.seeing[i] = false
      for (const m of midges) {
        const p = m.character.position
        const d = Math.hypot(p.x - eye.x, p.y - eye.y)
        if (d > w.range || d === 0) continue
        const off = Math.atan2(p.y - eye.y, p.x - eye.x) - angle
        if (Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) > w.spread * DEG) continue
        const dir = { x: (p.x - eye.x) / d, y: (p.y - eye.y) / d }
        const hit = this.game.physics.castRay(new RAPIER.Ray(rim(eye, dir), dir), d, true)
        if (hit?.collider.handle === m.character.collider.handle) {
          m.character.limp = true
          this.seeing[i] = true
        }
      }
    })
  }

  drawBehind(ctx: CanvasRenderingContext2D) {
    const { world, physics, midges } = this.game
    const characters = new Set(midges.map((m) => m.character.collider.handle))
    this.watchers.forEach((w, i) => {
      const eye = world.toScreen(w)
      const angle = this.angles[i]
      // The gaze stops at the level but passes through Midge, so the cone
      // shows where it can reach.
      const points: Vec[] = [eye]
      for (let r = 0; r <= RAYS; r++) {
        const a = angle - w.spread * DEG + (2 * w.spread * DEG * r) / RAYS
        const dir = { x: Math.cos(a), y: Math.sin(a) }
        const hit = physics.castRay(new RAPIER.Ray(rim(eye, dir), dir), w.range - EYE_RADIUS, true, undefined, undefined,
          undefined, undefined, (c) => !characters.has(c.handle))
        const d = EYE_RADIUS + (hit ? hit.timeOfImpact : w.range - EYE_RADIUS)
        points.push({ x: eye.x + dir.x * d, y: eye.y + dir.y * d })
      }
      const glow = ctx.createRadialGradient(eye.x, eye.y, 0, eye.x, eye.y, w.range)
      const colour = this.seeing[i] ? '255,120,90' : '255,236,170'
      glow.addColorStop(0, `rgba(${colour},0.45)`)
      glow.addColorStop(1, `rgba(${colour},0)`)
      ctx.fillStyle = glow
      ctx.beginPath()
      points.forEach((p, j) => (j ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)))
      ctx.closePath()
      ctx.fill()
      drawEye(ctx, eye, angle, this.seeing[i])
    })
  }
}

function rim(eye: Vec, dir: Vec): Vec {
  return { x: eye.x + dir.x * EYE_RADIUS, y: eye.y + dir.y * EYE_RADIUS }
}

function drawEye(ctx: CanvasRenderingContext2D, at: Vec, angle: number, seeing: boolean) {
  ctx.save()
  ctx.translate(at.x, at.y)
  ctx.fillStyle = '#1d2230'
  ctx.beginPath()
  ctx.arc(0, 0, 0.42, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#f2efe6'
  ctx.beginPath()
  ctx.ellipse(0, 0, 0.32, 0.2, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = seeing ? '#c0392b' : '#1d2230'
  ctx.beginPath()
  ctx.arc(Math.cos(angle) * 0.14, Math.sin(angle) * 0.08, 0.1, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}
