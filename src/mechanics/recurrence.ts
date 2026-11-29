import type { Game } from '../game'
import type { Vec } from '../level'
import type { Mechanic } from '.'

// Older remains crumble away, so a level can't be filled in completely.
const MAX_REMAINS = 12
const WIDTH = 1.1
const HEIGHT = 0.4

// Sisyphus: wherever an attempt ended, Midge's remains stay behind as a
// stone, solid enough for the next Midge to climb.
export class Recurrence implements Mechanic {
  private readonly stones: Vec[]

  constructor(private readonly game: Game) {
    this.stones = game.remains.slice(-MAX_REMAINS)
    for (const s of this.stones) game.world.addBlock({ x: s.x - WIDTH / 2, y: s.y, w: WIDTH, h: HEIGHT, surface: 'remains' })
  }

  // A sleeping face on each stone.
  drawBehind(ctx: CanvasRenderingContext2D) {
    ctx.strokeStyle = '#4a4740'
    ctx.lineWidth = 0.025
    for (const s of this.stones) {
      const p = this.game.world.toScreen(s)
      ctx.beginPath()
      for (const dx of [0.22, 0.36]) {
        ctx.moveTo(p.x + dx - 0.05, p.y + 0.24)
        ctx.quadraticCurveTo(p.x + dx, p.y + 0.2, p.x + dx + 0.05, p.y + 0.24)
      }
      ctx.stroke()
    }
  }
}
