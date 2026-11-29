import type { Game } from '../game'
import type { Mechanic } from '.'

// After finishing, a beat of calm, then the phone seems to tip and Midge
// stumbles, as if the ground were still a dream's.
const TIP_AT = 1.4
const TIP_LENGTH = 1.1
const TIP_ANGLE = 0.4
const SHOVE = 32
const SHOVE_LENGTH = 0.2
export const OUTRO_DELAY = 3.4

// Zhuangzi's butterfly: Midge wakes, and isn't sure she has.
export class Waking implements Mechanic {
  constructor(private readonly game: Game) {}

  before(dt: number) {
    const g = this.game
    if (g.status !== 'won') return
    const t = g.statusTime - TIP_AT
    g.twist = t > 0 && t < TIP_LENGTH ? TIP_ANGLE * Math.sin((Math.PI * t) / TIP_LENGTH) : 0
    if (t > 0 && t < SHOVE_LENGTH) g.midge.character.push(dt, { x: SHOVE, y: 0 })
  }

  // The butterfly circles the flag, then flies off once Midge stumbles.
  drawFront(ctx: CanvasRenderingContext2D) {
    const g = this.game
    const f = g.world.toScreen(g.level.flags[0])
    const t = g.elapsed
    const away = g.status === 'won' ? Math.max(0, g.statusTime - TIP_AT) : 0
    const x = f.x + Math.cos(t * 0.9) * 1.6 - away * 2.5
    const y = f.y + 2.2 + Math.sin(t * 1.7) * 0.5 + away * 1.8
    const flap = Math.abs(Math.sin(t * 14))
    ctx.save()
    ctx.translate(x, y)
    ctx.fillStyle = '#e9a23b'
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.ellipse(side * 0.14 * flap, 0.06, 0.16 * flap + 0.02, 0.12, side * 0.5, 0, Math.PI * 2)
      ctx.ellipse(side * 0.1 * flap, -0.1, 0.1 * flap + 0.015, 0.08, -side * 0.4, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.fillStyle = '#2a2a2a'
    ctx.fillRect(-0.015, -0.14, 0.03, 0.26)
    ctx.restore()
  }
}
