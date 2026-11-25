import { RIDE_HEIGHT, TORSO_HALF_HEIGHT, TORSO_RADIUS, type Character } from './character'
import { isOffscreen, type Game } from './game'
import type { View } from './view'
import type { World } from './world'

const GRID_SPACING = 1
const ARROW_INSET = 0.5
const ARROW_SIZE = 0.35

export function render(view: View, game: Game) {
  const { ctx } = view
  const { world, character } = game
  view.begin()

  const o = world.offset
  ctx.save()
  ctx.translate(o.x, o.y)
  drawGrid(view, o)
  drawLevel(ctx, world)
  ctx.restore()

  drawCharacter(ctx, character)
  if (isOffscreen(character.position, view.halfExtents)) drawOffscreenArrow(view, character)
  if (game.status === 'won') drawMessage(view, 'Done', 'Tap to play again')
}

// Points from the screen edge towards the character.
function drawOffscreenArrow(view: View, character: Character) {
  const { ctx } = view
  const p = character.position
  const half = view.halfExtents
  const scale = Math.min(
    (half.x - ARROW_INSET) / Math.abs(p.x || 1e-6),
    (half.y - ARROW_INSET) / Math.abs(p.y || 1e-6),
  )
  const angle = Math.atan2(p.y, p.x)
  ctx.save()
  ctx.translate(p.x * scale, p.y * scale)
  ctx.rotate(angle)
  ctx.fillStyle = '#f2efe6'
  ctx.beginPath()
  ctx.moveTo(ARROW_SIZE, 0)
  ctx.lineTo(-ARROW_SIZE * 0.6, ARROW_SIZE * 0.6)
  ctx.lineTo(-ARROW_SIZE * 0.6, -ARROW_SIZE * 0.6)
  ctx.fill()
  ctx.restore()
}

function drawMessage(view: View, title: string, subtitle: string) {
  const { ctx } = view
  const dpr = view.canvas.width / view.width
  ctx.save()
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.fillStyle = 'rgba(0,0,0,0.4)'
  ctx.fillRect(0, 0, view.width, view.height)
  ctx.fillStyle = '#f2efe6'
  ctx.textAlign = 'center'
  ctx.font = 'bold 48px system-ui, sans-serif'
  ctx.fillText(title, view.width / 2, view.height / 2)
  ctx.font = '18px system-ui, sans-serif'
  ctx.fillText(subtitle, view.width / 2, view.height / 2 + 36)
  ctx.restore()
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

// Placeholder legs until the limb simulation exists.
function drawCharacter(ctx: CanvasRenderingContext2D, character: Character) {
  const p = character.body.translation()
  const r = TORSO_RADIUS
  const half = TORSO_HALF_HEIGHT
  const angle = character.body.rotation()
  const hip = { x: p.x + Math.sin(angle) * (half + r * 0.5), y: p.y - Math.cos(angle) * (half + r * 0.5) }
  const foot = character.ground?.point ?? {
    x: hip.x + Math.sin(angle) * (RIDE_HEIGHT - half - r * 0.5),
    y: hip.y - Math.cos(angle) * (RIDE_HEIGHT - half - r * 0.5),
  }
  ctx.strokeStyle = '#f2efe6'
  ctx.lineWidth = 0.08
  ctx.lineCap = 'round'
  ctx.beginPath()
  for (const side of [-0.1, 0.1]) {
    ctx.moveTo(hip.x + side, hip.y)
    ctx.lineTo(foot.x + side, foot.y)
  }
  ctx.stroke()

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
