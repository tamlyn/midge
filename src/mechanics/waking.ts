import type { Game } from '../game'
import type { Mechanic } from '.'

// After finishing, a beat of calm, then the phone seems to tip and Midge
// stumbles, as if the ground were still a dream's.
const TIP_AT = 1.4
const TIP_LENGTH = 1.1
const TIP_ANGLE = 0.4
const SHOVE = 32
const SHOVE_LENGTH = 0.2

// Zhuangzi's butterfly: Midge wakes, and isn't sure she has.
export class Waking implements Mechanic {
  // Long enough to see her stumble before the question appears.
  readonly messageDelay = 3.4

  constructor(private readonly game: Game) {}

  before(dt: number) {
    const game = this.game
    if (game.status !== 'won') return
    const t = game.statusTime - TIP_AT
    game.twist = t > 0 && t < TIP_LENGTH ? TIP_ANGLE * Math.sin((Math.PI * t) / TIP_LENGTH) : 0
    if (t > 0 && t < SHOVE_LENGTH) game.midge.character.push(dt, { x: SHOVE, y: 0 })
  }

  // The butterfly circles the flag, then flies off once Midge stumbles.
  drawFront(ctx: CanvasRenderingContext2D) {
    const game = this.game
    const f = game.world.toScreen(game.level.flags[0])
    const t = game.elapsed
    const away = game.status === 'won' ? Math.max(0, game.statusTime - TIP_AT) : 0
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
