import type { Game } from '../game'
import type { Vec } from '../level'
import type { View } from '../view'
import { clamp } from '../vec'
import type { Mechanic } from '.'

// Seconds of the level's time per metre of vertical drag.
const TIME_PER_METER = 0.6

// The block universe: vertical drags move the level through time as
// horizontal ones move it through space. Midge keeps her own time.
export class BlockUniverse implements Mechanic {
  private readonly duration: number

  constructor(private readonly game: Game) {
    game.world.timeFlows = false
    this.duration = game.level.duration ?? 10
  }

  pan(delta: Vec): Vec {
    const world = this.game.world
    world.time = clamp(world.time + delta.y * TIME_PER_METER, 0, this.duration)
    return { x: delta.x, y: 0 }
  }

  // Where in time the level is, as a gauge down the right-hand edge.
  drawFront(ctx: CanvasRenderingContext2D, view: View) {
    const h = view.halfExtents
    const x = h.x - 0.45
    const top = h.y - 0.8
    const bottom = -h.y + 0.8
    const at = bottom + ((top - bottom) * this.game.world.time) / this.duration
    ctx.strokeStyle = 'rgba(255,241,221,0.5)'
    ctx.lineWidth = 0.03
    ctx.beginPath()
    ctx.moveTo(x, bottom)
    ctx.lineTo(x, top)
    for (let s = 0; s <= this.duration; s++) {
      const y = bottom + ((top - bottom) * s) / this.duration
      ctx.moveTo(x - 0.08, y)
      ctx.lineTo(x + 0.08, y)
    }
    ctx.stroke()
    ctx.fillStyle = '#f0c040'
    ctx.beginPath()
    ctx.arc(x, at, 0.14, 0, Math.PI * 2)
    ctx.fill()
  }
}
