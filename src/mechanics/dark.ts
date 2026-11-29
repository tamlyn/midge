import type { Game } from '../game'
import type { Vec } from '../level'
import type { View } from '../view'
import type { Mechanic } from '.'

const FADE_SECONDS = 5
const REVEAL_RADIUS = 0.75
// Touches closer together than this count as the same place.
const GRID = 0.3

// Molyneux: the level is dark except where Midge's hands and feet have touched
// it, and those places fade again.
export class Dark implements Mechanic {
  // Level coordinates and when last touched, keyed by grid cell.
  private readonly touches = new Map<string, { at: Vec; time: number }>()
  private overlay: HTMLCanvasElement | null = null

  constructor(private readonly game: Game) {}

  after() {
    const { world, midges, elapsed } = this.game
    const feel = (at: Vec) => {
      const key = `${Math.round(at.x / GRID)},${Math.round(at.y / GRID)}`
      this.touches.set(key, { at, time: elapsed })
    }
    for (const m of midges) {
      for (const touch of m.limbs.touches) if (touch.solid.body === world.body) feel(touch.at)
      // Planted feet don't collide, so standing counts as touching too.
      const ground = m.character.ground
      if (ground && m.character.state === 'standing') feel(world.toLevel(ground.point))
    }
    for (const [key, t] of this.touches) if (elapsed - t.time > FADE_SECONDS) this.touches.delete(key)
  }

  drawBehind(ctx: CanvasRenderingContext2D, view: View) {
    const { canvas } = view
    this.overlay ??= document.createElement('canvas')
    const overlay = this.overlay
    if (overlay.width !== canvas.width || overlay.height !== canvas.height) {
      overlay.width = canvas.width
      overlay.height = canvas.height
    }
    const o = overlay.getContext('2d')!
    o.setTransform(ctx.getTransform())
    o.globalCompositeOperation = 'source-over'
    o.fillStyle = '#05060a'
    const h = view.halfExtents
    o.fillRect(-h.x, -h.y, h.x * 2, h.y * 2)
    o.globalCompositeOperation = 'destination-out'
    for (const { at, time } of this.touches.values()) {
      const p = this.game.world.toScreen(at)
      const strength = 1 - (this.game.elapsed - time) / FADE_SECONDS
      const g = o.createRadialGradient(p.x, p.y, 0, p.x, p.y, REVEAL_RADIUS)
      g.addColorStop(0, `rgba(0,0,0,${0.9 * strength})`)
      g.addColorStop(1, 'rgba(0,0,0,0)')
      o.fillStyle = g
      o.fillRect(p.x - REVEAL_RADIUS, p.y - REVEAL_RADIUS, REVEAL_RADIUS * 2, REVEAL_RADIUS * 2)
    }
    ctx.save()
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.drawImage(overlay, 0, 0)
    ctx.restore()

    // A faint glint so there's something to head for.
    for (const f of this.game.level.flags) {
      const p = this.game.world.toScreen(f)
      const pulse = 0.5 + 0.5 * Math.sin(this.game.elapsed * 2)
      ctx.fillStyle = `rgba(240,192,64,${0.25 + 0.35 * pulse})`
      ctx.beginPath()
      ctx.arc(p.x + 0.3, p.y + 1.35, 0.12, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}
