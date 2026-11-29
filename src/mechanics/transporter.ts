import { RIDE_HEIGHT } from '../character'
import type { Game } from '../game'
import type { Vec } from '../level'
import type { Mechanic } from '.'

const PAD_REACH = 0.6
const FLASH_SECONDS = 0.6

// Parfit's fission: standing on the pad makes a second Midge at the receiver.
// The first stays where she is. Neither is more Midge than the other.
export class Transporter implements Mechanic {
  private split = false
  private flash = 0

  constructor(private readonly game: Game) {}

  private get ends(): { pad: Vec; receiver: Vec } {
    return this.game.level.transporter!
  }

  after(dt: number) {
    this.flash = Math.max(0, this.flash - dt)
    if (this.split || this.game.status !== 'playing') return
    const c = this.game.midge.character
    const at = this.game.world.toLevel(c.position)
    const { pad, receiver } = this.ends
    if (!c.ground || Math.abs(at.x - pad.x) > PAD_REACH || Math.abs(at.y - RIDE_HEIGHT - pad.y) > PAD_REACH) return
    const p = this.game.world.toScreen(receiver)
    const copy = this.game.addMidge({ x: p.x, y: p.y + RIDE_HEIGHT })
    copy.character.body.setLinvel(c.body.linvel(), true)
    this.split = true
    this.flash = FLASH_SECONDS
  }

  drawBehind(ctx: CanvasRenderingContext2D) {
    const { world, elapsed } = this.game
    const glow = this.split ? 0.25 : 0.55 + 0.25 * Math.sin(elapsed * 4)
    for (const end of [this.ends.pad, this.ends.receiver]) {
      const p = world.toScreen(end)
      ctx.fillStyle = `rgba(150,220,255,${glow})`
      ctx.beginPath()
      ctx.ellipse(p.x, p.y + 0.04, 0.55, 0.1, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = `rgba(150,220,255,${glow * 0.8})`
      ctx.lineWidth = 0.05
      ctx.beginPath()
      ctx.moveTo(p.x - 0.55, p.y)
      ctx.lineTo(p.x - 0.55, p.y + 1.6)
      ctx.quadraticCurveTo(p.x, p.y + 2.1, p.x + 0.55, p.y + 1.6)
      ctx.lineTo(p.x + 0.55, p.y)
      ctx.stroke()
      if (this.flash > 0) {
        ctx.fillStyle = `rgba(220,245,255,${this.flash / FLASH_SECONDS})`
        ctx.fillRect(p.x - 0.55, p.y, 1.1, 1.6)
      }
    }
  }
}
