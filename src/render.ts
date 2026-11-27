import { TORSO_HALF_HEIGHT, TORSO_RADIUS, type Character } from './character'
import { isOffscreen, type Game } from './game'
import type { Idle } from './idle'
import { SURFACES } from './level'
import { toScreen, type Limb, type Limbs } from './limbs'
import type { View } from './view'
import type { World } from './world'

const GRID_SPACING = 1
const ARROW_INSET = 0.5
const ARROW_SIZE = 0.35
const COUNTDOWN_INSET = 0.9

export function render(view: View, game: Game, levelIndex: number, levelCount: number) {
  const { ctx } = view
  const { world, character } = game
  view.begin()

  const o = world.offset
  ctx.save()
  ctx.translate(o.x, o.y)
  drawGrid(view, o)
  drawLevel(ctx, world)
  ctx.restore()

  drawCharacter(ctx, character, game.limbs, game.idle)
  if (isOffscreen(character.position, view.halfExtents)) drawOffscreenArrow(view, character, game.countdown)
  drawLevelName(view, `${levelIndex + 1}. ${world.level.name}`)
  if (game.status === 'won') {
    if (levelIndex < levelCount - 1) drawMessage(view, 'Done', 'Tap for the next level')
    else drawMessage(view, 'All done!', 'Tap to start again from level 1')
  }
}

function drawLevelName(view: View, name: string) {
  const { ctx } = view
  const dpr = view.canvas.width / view.width
  ctx.save()
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.fillStyle = 'rgba(242,239,230,0.5)'
  ctx.font = 'bold 16px system-ui, sans-serif'
  ctx.textBaseline = 'top'
  ctx.fillText(name, 16, 16)
  ctx.restore()
}

// Points from the screen edge towards the character, with the countdown to the
// level restarting just inside it.
function drawOffscreenArrow(view: View, character: Character, countdown: number | null) {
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

  if (countdown === null) return
  const inset = Math.hypot(p.x, p.y) * scale - COUNTDOWN_INSET
  const at = { x: Math.cos(angle) * inset, y: Math.sin(angle) * inset }
  const dpr = view.canvas.width / view.width
  ctx.save()
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.fillStyle = '#f0c040'
  ctx.font = 'bold 40px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(
    String(countdown),
    view.width / 2 + at.x * view.pixelsPerMetre,
    view.height / 2 - at.y * view.pixelsPerMetre,
  )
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
  for (const b of world.level.blocks) {
    ctx.fillStyle = SURFACES[b.surface ?? 'ground'].colour
    ctx.fillRect(b.x, b.y, b.w, b.h)
  }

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

const SKIN = '#f2efe6'
const FAR_SKIN = '#b9b5ab'
const OUTLINE = '#1d2230'
const LIMB_WIDTH = 0.09
const OUTLINE_WIDTH = 0.03

function drawCharacter(ctx: CanvasRenderingContext2D, character: Character, limbs: Limbs, idle: Idle) {
  for (const limb of limbs.limbs) if (limb.side === 'far') drawLimb(ctx, limb, FAR_SKIN)

  const p = character.body.translation()
  const r = TORSO_RADIUS
  const half = TORSO_HALF_HEIGHT
  ctx.save()
  ctx.translate(p.x, p.y)
  ctx.rotate(character.body.rotation())
  ctx.fillStyle = SKIN
  ctx.beginPath()
  ctx.arc(0, half, r, 0, Math.PI)
  ctx.arc(0, -half, r, Math.PI, Math.PI * 2)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = OUTLINE
  ctx.lineWidth = OUTLINE_WIDTH
  ctx.stroke()
  ctx.restore()
  drawFace(ctx, character, limbs.facing, idle)

  for (const limb of limbs.limbs) if (limb.side === 'near') drawLimb(ctx, limb, SKIN)
}

function drawLimb(ctx: CanvasRenderingContext2D, limb: Limb, colour: string) {
  const [a, b, c] = limb.points
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(a.pos.x, a.pos.y)
  ctx.lineTo(b.pos.x, b.pos.y)
  ctx.lineTo(c.pos.x, c.pos.y)
  ctx.strokeStyle = OUTLINE
  ctx.lineWidth = LIMB_WIDTH + OUTLINE_WIDTH * 2
  ctx.stroke()
  ctx.strokeStyle = colour
  ctx.lineWidth = LIMB_WIDTH
  ctx.stroke()
}

// Eyes sit towards the facing side; pupils look where the character is going,
// in screen space, so they keep looking the right way as the body tumbles.
// Standing idle, they look around relative to the body instead.
function drawFace(ctx: CanvasRenderingContext2D, character: Character, facing: number, idle: Idle) {
  const look = idle.look ? rotate(idle.look, character.body.rotation()) : travelLook(character)
  const rotation = character.body.rotation()
  for (const dx of [0.02, 0.13]) {
    const eye = toScreen(character, { x: facing * dx, y: 0.2 })
    // At rest the pupils sit towards the facing side, turning with the body.
    const pupil = toScreen(character, { x: facing * (dx + 0.012), y: 0.2 })
    ctx.fillStyle = '#fff'
    ctx.strokeStyle = '#2a2a2a'
    ctx.lineWidth = 0.012
    ctx.beginPath()
    ctx.ellipse(eye.x, eye.y, 0.055, 0.055 * idle.eyeOpen, rotation, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    if (idle.eyeOpen < 0.5) continue
    ctx.fillStyle = '#1d2230'
    ctx.beginPath()
    ctx.arc(pupil.x + look.x * 0.025, pupil.y + look.y * 0.025, 0.025, 0, Math.PI * 2)
    ctx.fill()
  }
}

function travelLook(character: Character): { x: number; y: number } {
  const v = character.body.linvel()
  const speed = Math.hypot(v.x, v.y)
  if (speed <= 0.5) return { x: 0, y: 0 }
  const k = Math.min(1, speed / 3) / speed
  return { x: v.x * k, y: v.y * k }
}

function rotate(v: { x: number; y: number }, angle: number) {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  return { x: v.x * c - v.y * s, y: v.x * s + v.y * c }
}
