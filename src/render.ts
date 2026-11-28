import { TORSO_HALF_HEIGHT, TORSO_RADIUS, type Character } from './character'
import { isOffscreen, MEMORY_SECONDS, MEMORY_WIDTH, type Game } from './game'
import type { Idle } from './idle'
import { SURFACES } from './level'
import { toScreen, type Limb, type Limbs } from './limbs'
import type { View } from './view'
import type { World } from './world'

const ARROW_INSET = 0.5
const ARROW_SIZE = 0.35
const COUNTDOWN_INSET = 0.9

export function render(view: View, game: Game, levelIndex: number, levelCount: number) {
  const { ctx } = view
  const { world, character } = game
  view.begin()

  const o = world.offset
  drawLandscape(view, world)
  ctx.save()
  ctx.translate(o.x, o.y)
  drawLevel(ctx, world)
  ctx.restore()

  if (game.memory) {
    const { point, remaining } = game.memory
    const left = point.x - MEMORY_WIDTH / 2
    ctx.fillStyle = 'rgba(155,245,218,0.22)'
    ctx.fillRect(left, point.y - 0.09, MEMORY_WIDTH, 0.09)
    ctx.fillStyle = '#bcffdf'
    ctx.fillRect(left, point.y - 0.035, MEMORY_WIDTH * remaining / MEMORY_SECONDS, 0.035)
  }
  drawCharacter(ctx, character, game.limbs, game.idle)
  if (isOffscreen(character.position, view.halfExtents)) drawOffscreenArrow(view, character, game.countdown)
  drawLevelName(view, `${levelIndex + 1}  /  ${world.level.name}`)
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
  ctx.fillStyle = '#fff1dd'
  ctx.font = '20px Georgia, serif'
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

// Distant ridges shift by different fractions of the pan. All scenery is
// sampled in metres so resizing the canvas preserves the landscape.
function drawLandscape(view: View, world: World) {
  const { ctx, halfExtents: h } = view
  const o = world.offset
  const sky = ctx.createLinearGradient(0, h.y, 0, -h.y)
  const dusk = world.level.rule === 'flee'
  sky.addColorStop(0, dusk ? '#392c49' : '#182c40')
  sky.addColorStop(0.7, dusk ? '#c47b6a' : '#789e9c')
  sky.addColorStop(1, '#cbb599')
  ctx.fillStyle = sky
  ctx.fillRect(-h.x, -h.y, h.x * 2, h.y * 2)
  ctx.save()
  ctx.translate(h.x * 0.52 + o.x * 0.018, h.y * 0.53 + o.y * 0.018)
  ctx.fillStyle = dusk ? '#ffd4a3' : '#f3d5ae'
  ctx.beginPath()
  ctx.arc(0, 0, 0.5, 0, 2 * Math.PI)
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,229,190,.28)'
  ctx.lineWidth = 0.012
  for (const radius of [0.57, 0.61]) {
    ctx.beginPath()
    ctx.arc(0, 0, radius, 0, 2 * Math.PI)
    ctx.stroke()
  }
  ctx.restore()
  for (let layer = 0; layer < 3; layer++) {
    const speed = [0.07, 0.18, 0.35][layer]
    const baseline = 0.45 - layer * 0.9 + Math.tanh(o.y * speed) * 0.85
    ctx.fillStyle = (dusk ? ['#99717b', '#725668', '#43394f'] : ['#779493', '#50787a', '#33575e'])[layer]
    ctx.beginPath()
    ctx.moveTo(-h.x, -h.y)
    for (let x = -h.x; x < h.x + 0.06; x += 0.055) {
      const t = x - o.x * speed + layer * 8
      const ridge = Math.abs(Math.sin(t * 0.49)) * 0.9 + Math.sin(t * 1.7) * 0.19 + Math.sin(t * 6.8) * 0.055
      ctx.lineTo(x, baseline + ridge)
    }
    ctx.lineTo(h.x + 0.06, -h.y)
    ctx.fill()
  }
}

function drawLevel(ctx: CanvasRenderingContext2D, world: World) {
  for (const b of world.level.blocks) {
    const top = b.y + b.h
    const rise = b.rise ?? 0
    ctx.fillStyle = b.surface ? SURFACES[b.surface].colour : '#263c46'
    ctx.beginPath()
    ctx.moveTo(b.x, b.y)
    ctx.lineTo(b.x + b.w, b.y)
    ctx.lineTo(b.x + b.w, top + rise)
    ctx.lineTo(b.x, top)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = b.surface === 'memory' ? '#b8ffe2' : b.surface === 'ice' ? '#dcffff' : '#d7c79e'
    ctx.lineWidth = 0.045
    ctx.beginPath()
    ctx.moveTo(b.x, top - 0.025)
    ctx.lineTo(b.x + b.w, top + rise - 0.025)
    ctx.stroke()
    // Fine hatch marks follow the cut edge of the rock.
    ctx.strokeStyle = 'rgba(203,222,208,.21)'
    ctx.lineWidth = 0.014
    ctx.beginPath()
    for (let dx = 0.12; dx < b.w - 0.1; dx += 0.15) {
      const y = top + rise * dx / b.w - 0.08
      ctx.moveTo(b.x + dx, y)
      ctx.lineTo(b.x + dx - 0.085, y - 0.13)
    }
    ctx.stroke()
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
