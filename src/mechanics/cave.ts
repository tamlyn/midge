import { clamp } from '../character'
import type { Game } from '../game'
import { drawFlags, drawMidge, drawSolids, SILHOUETTE } from '../render'
import type { View } from '../view'
import type { Mechanic } from '.'

// How far past the cave mouth the light takes to come up fully.
const DAWN_LENGTH = 7
// Shapes carried along the parapet behind the prisoners, cast on the wall.
const PUPPETS = ['jar', 'bird', 'figure', 'horse', 'jar', 'figure'] as const
const PUPPET_SPACING = 7
const PUPPET_SPEED = 0.6

// Plato's cave: until Midge walks out of the cave mouth, everything is a
// shadow on a firelit wall.
export class Cave implements Mechanic {
  constructor(private readonly game: Game) {}

  private get light(): number {
    const x = this.game.world.toLevel(this.game.midge.character.position).x
    return clamp((x - (this.game.level.caveMouth ?? 0)) / DAWN_LENGTH, 0, 1)
  }

  drawFront(ctx: CanvasRenderingContext2D, view: View) {
    const light = this.light
    if (light >= 1) return
    const h = view.halfExtents
    const { world, elapsed } = this.game
    const o = world.offset
    ctx.save()
    ctx.globalAlpha = 1 - light
    const flicker = 0.9 + 0.06 * Math.sin(elapsed * 13) + 0.04 * Math.sin(elapsed * 31)
    const fire = ctx.createRadialGradient(-h.x * 0.6, -h.y, 0, -h.x * 0.6, -h.y, h.x * 2.2 * flicker)
    fire.addColorStop(0, '#f0a04a')
    fire.addColorStop(0.5, '#a5512a')
    fire.addColorStop(1, '#2a140e')
    ctx.fillStyle = fire
    ctx.fillRect(-h.x, -h.y, h.x * 2, h.y * 2)

    ctx.fillStyle = 'rgba(25,10,6,0.55)'
    const drift = elapsed * PUPPET_SPEED - o.x * 0.5
    const span = PUPPETS.length * PUPPET_SPACING
    PUPPETS.forEach((kind, i) => {
      const x = ((((i * PUPPET_SPACING - drift) % span) + span) % span) - span / 2
      drawPuppet(ctx, kind, x, 1.2 + o.y * 0.5)
    })

    drawSolids(ctx, world, SILHOUETTE.outline)
    drawFlags(ctx, this.game, SILHOUETTE.outline)
    for (const m of this.game.midges) drawMidge(ctx, m, SILHOUETTE)
    ctx.restore()
  }
}

function drawPuppet(ctx: CanvasRenderingContext2D, kind: (typeof PUPPETS)[number], x: number, y: number) {
  ctx.beginPath()
  switch (kind) {
    case 'jar':
      ctx.ellipse(x, y + 0.5, 0.45, 0.55, 0, 0, Math.PI * 2)
      ctx.rect(x - 0.15, y + 0.9, 0.3, 0.45)
      ctx.rect(x - 0.3, y + 1.3, 0.6, 0.1)
      break
    case 'bird':
      ctx.ellipse(x, y + 0.9, 0.5, 0.18, 0, 0, Math.PI * 2)
      ctx.moveTo(x - 0.2, y + 0.95)
      ctx.lineTo(x + 0.15, y + 1.6)
      ctx.lineTo(x + 0.3, y + 0.95)
      ctx.arc(x + 0.55, y + 1.0, 0.14, 0, Math.PI * 2)
      break
    case 'figure':
      ctx.arc(x, y + 1.55, 0.22, 0, Math.PI * 2)
      ctx.moveTo(x - 0.4, y)
      ctx.lineTo(x, y + 1.35)
      ctx.lineTo(x + 0.4, y)
      break
    case 'horse':
      ctx.ellipse(x, y + 0.8, 0.8, 0.3, 0, 0, Math.PI * 2)
      ctx.ellipse(x + 0.85, y + 1.2, 0.35, 0.16, -0.7, 0, Math.PI * 2)
      for (const dx of [-0.55, -0.35, 0.35, 0.55]) ctx.rect(x + dx - 0.05, y, 0.1, 0.7)
      break
  }
  ctx.fill()
}
