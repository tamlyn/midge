import RAPIER from '@dimforge/rapier2d-compat'
import type { Character } from '../character'
import type { Game } from '../game'
import type { Bell, Vec } from '../level'
import type { Mechanic } from '.'

const TOUCH_REACH = 0.9
// Ringing bells nearer to equally far than this leave Midge unable to choose.
const INDIFFERENCE = 0.12

// A borrowed centre: while a bell rings, Midge walks towards it instead of the
// screen centre. Between two equally distant ringing bells she can't choose,
// as Buridan's ass couldn't, and stands still.
export class Bells implements Mechanic {
  // Seconds each bell has left to ring.
  private readonly ringing: number[]
  private readonly touched: boolean[]

  constructor(private readonly game: Game) {
    this.ringing = this.bells.map((b) => (b.ring === undefined ? Infinity : 0))
    this.touched = this.bells.map(() => false)
  }

  private get bells(): Bell[] {
    return this.game.level.bells ?? []
  }

  private position(bell: Bell): Vec {
    const base = bell.on === undefined ? { x: 0, y: 0 } : this.game.world.moverOffset(bell.on)
    return this.game.world.toScreen({ x: bell.x + base.x, y: bell.y + base.y })
  }

  before(dt: number) {
    const characters = this.game.midges.map((m) => m.character)
    const at = this.bells.map((b) => this.position(b))
    this.bells.forEach((bell, i) => {
      this.ringing[i] = Math.max(0, this.ringing[i] - dt)
      // A bell rings as Midge reaches it, not for as long as she stays.
      const touched = characters.some(({ position: p }) => Math.hypot(at[i].x - p.x, at[i].y - p.y) < TOUCH_REACH)
      const reached = touched && !this.touched[i]
      this.touched[i] = touched
      if (!reached) return
      if (bell.ring !== undefined) {
        this.ringing[i] = bell.ring
      } else if (this.ringing[i] > 0) {
        // Choosing one bell of a group is choosing against the others.
        this.bells.forEach((other, j) => {
          if (other.ring === undefined && other.group === bell.group) this.ringing[j] = 0
        })
      }
    })
    for (const c of characters) this.listen(c, at)
  }

  private listen(c: Character, at: Vec[]) {
    const p = c.position
    const heard = at
      .map((pos, i) => ({ pos, d: Math.abs(pos.x - p.x), i }))
      .filter(({ pos, i }) => this.ringing[i] > 0 && this.audible(c, pos))
      .sort((a, b) => a.d - b.d)
    if (heard.length === 0) return
    const torn = heard.length > 1 && heard[1].d - heard[0].d < INDIFFERENCE * heard[1].d
    c.goal = torn ? null : heard[0].pos
  }

  // Bells can't be heard through the level.
  private audible(c: Character, bell: Vec): boolean {
    const p = c.position
    const d = Math.hypot(bell.x - p.x, bell.y - p.y)
    if (d < TOUCH_REACH) return true
    const ray = new RAPIER.Ray(p, { x: (bell.x - p.x) / d, y: (bell.y - p.y) / d })
    return !this.game.physics.castRay(ray, d, true, undefined, undefined, undefined, c.body,
      (other) => !this.game.midges.some((m) => m.character.collider.handle === other.handle))
  }

  drawBehind(ctx: CanvasRenderingContext2D) {
    const { elapsed } = this.game
    this.bells.forEach((bell, i) => {
      const p = this.position(bell)
      const ringing = this.ringing[i] > 0
      const swing = ringing ? Math.sin(elapsed * 9) * 0.3 : 0
      ctx.strokeStyle = '#d7c79e'
      ctx.lineWidth = 0.03
      ctx.beginPath()
      ctx.moveTo(p.x, p.y + 0.55)
      ctx.lineTo(p.x, p.y + 0.9)
      ctx.stroke()
      ctx.save()
      ctx.translate(p.x, p.y + 0.55)
      ctx.rotate(swing)
      ctx.fillStyle = '#d9a441'
      ctx.beginPath()
      ctx.moveTo(-0.08, 0)
      ctx.quadraticCurveTo(-0.14, -0.3, -0.26, -0.42)
      ctx.lineTo(0.26, -0.42)
      ctx.quadraticCurveTo(0.14, -0.3, 0.08, 0)
      ctx.closePath()
      ctx.fill()
      ctx.beginPath()
      ctx.arc(0, -0.46, 0.06, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
      if (!ringing) return
      ctx.strokeStyle = 'rgba(255,226,150,0.6)'
      ctx.lineWidth = 0.025
      for (let k = 0; k < 3; k++) {
        const r = 0.45 + ((elapsed * 1.5 + k / 3) % 1) * 0.6
        ctx.beginPath()
        ctx.arc(p.x, p.y + 0.3, r, -0.7, 0.7)
        ctx.moveTo(p.x - r * Math.cos(0.7), p.y + 0.3 + r * Math.sin(0.7))
        ctx.arc(p.x, p.y + 0.3, r, Math.PI - 0.7, Math.PI + 0.7)
        ctx.stroke()
      }
      if (bell.ring !== undefined) {
        ctx.fillStyle = '#ffe2a0'
        ctx.fillRect(p.x - 0.4, p.y - 0.05, (0.8 * this.ringing[i]) / bell.ring, 0.04)
      }
    })
  }
}
