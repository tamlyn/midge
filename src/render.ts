import { CHARACTER_HEIGHT, CHARACTER_RADIUS, type Character } from './character'
import type { View } from './view'
import type { World } from './world'

const GRID_SPACING = 1

export function render(view: View, world: World, character: Character) {
  const { ctx } = view
  view.begin()

  const o = world.offset
  ctx.save()
  ctx.translate(o.x, o.y)
  drawGrid(view, o)
  drawLevel(ctx, world)
  ctx.restore()

  drawCharacter(ctx, character)
}

// A faint grid fixed to the world makes panning readable over empty space.
function drawGrid(view: View, offset: { x: number; y: number }) {
  const { ctx } = view
  const half = view.halfExtents
  const x0 = Math.floor((-half.x - offset.x) / GRID_SPACING) * GRID_SPACING
  const x1 = -offset.x + half.x
  const y0 = Math.floor((-half.y - offset.y) / GRID_SPACING) * GRID_SPACING
  const y1 = -offset.y + half.y
  ctx.beginPath()
  for (let x = x0; x <= x1; x += GRID_SPACING) {
    ctx.moveTo(x, y0)
    ctx.lineTo(x, y1)
  }
  for (let y = y0; y <= y1; y += GRID_SPACING) {
    ctx.moveTo(x0, y)
    ctx.lineTo(x1, y)
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.05)'
  ctx.lineWidth = 0.02
  ctx.stroke()
}

function drawLevel(ctx: CanvasRenderingContext2D, world: World) {
  ctx.fillStyle = '#5b6b8c'
  for (const b of world.level.blocks) ctx.fillRect(b.x, b.y, b.w, b.h)

  const f = world.level.flag
  ctx.strokeStyle = '#ddd'
  ctx.lineWidth = 0.06
  ctx.beginPath()
  ctx.moveTo(f.x, f.y)
  ctx.lineTo(f.x, f.y + 1.6)
  ctx.stroke()
  ctx.fillStyle = '#f0c040'
  ctx.beginPath()
  ctx.moveTo(f.x, f.y + 1.6)
  ctx.lineTo(f.x + 0.8, f.y + 1.35)
  ctx.lineTo(f.x, f.y + 1.1)
  ctx.fill()
}

function drawCharacter(ctx: CanvasRenderingContext2D, character: Character) {
  const p = character.body.translation()
  const r = CHARACTER_RADIUS
  const half = CHARACTER_HEIGHT / 2 - r
  ctx.save()
  ctx.translate(p.x, p.y)
  ctx.rotate(character.body.rotation())
  ctx.fillStyle = '#f2efe6'
  ctx.beginPath()
  ctx.arc(0, half, r, 0, Math.PI)
  ctx.arc(0, -half, r, Math.PI, Math.PI * 2)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}
