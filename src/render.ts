import { TORSO_HALF_HEIGHT, TORSO_RADIUS, type Character } from './character'
import { isOffscreen, type Game, type Midge } from './game'
import { drawLevelName, drawMessage, drawOffscreenArrow, drawQuote, drawTint } from './hud'
import type { Idle } from './idle'
import { SURFACES, type Block, type Disc } from './level'
import { toScreen, type Limb } from './limbs'
import { drawScenery } from './scenery'
import type { View } from './view'
import type { Solid, World } from './world'

export interface Palette {
  skin: string
  farSkin: string
  outline: string
  face: boolean
}

const NORMAL: Palette = { skin: '#f2efe6', farSkin: '#b9b5ab', outline: '#1d2230', face: true }
export const SILHOUETTE: Palette = { skin: '#120806', farSkin: '#120806', outline: '#120806', face: false }

export function render(view: View, game: Game, levelIndex: number, levelCount: number) {
  const { ctx } = view
  const { world } = game
  view.begin()

  drawScenery(view, game)
  drawSolids(ctx, world)
  for (const m of game.mechanics) m.drawBehind?.(ctx, view)
  drawFlags(ctx, game)
  for (const m of game.midges) drawMidge(ctx, m, NORMAL)
  for (const m of game.mechanics) m.drawFront?.(ctx, view)
  for (const m of game.midges) {
    if (isOffscreen(m.character.position, view.halfExtents)) drawOffscreenArrow(view, m.character, game.countdown(m))
  }

  drawLevelName(view, `${levelIndex + 1}  /  ${game.level.name}`)
  drawQuote(view, game)
  if (game.status === 'failing') drawTint(view, `rgba(120,20,20,${Math.min(0.35, game.statusTime)})`)
  if (game.status === 'won') {
    const delay = Math.max(0, ...game.mechanics.map((m) => m.messageDelay ?? 0))
    if (game.statusTime < delay) return
    const outro = game.level.outro
    if (levelIndex < levelCount - 1) drawMessage(view, outro ?? 'Done', 'Tap for the next level')
    else drawMessage(view, outro ?? 'All done!', 'Tap to start again from the cave')
  }
}

// With `fill`, every solid is one flat colour, for silhouettes.
export function drawSolids(ctx: CanvasRenderingContext2D, world: World, fill?: string) {
  for (const solid of world.solids) {
    const o = solid.body.translation()
    ctx.save()
    ctx.translate(o.x, o.y)
    if (solid.kind === 'disc') drawDisc(ctx, solid.disc, fill)
    else drawBlock(ctx, solid, solid.block, fill)
    ctx.restore()
  }
}

function blockOutline(ctx: CanvasRenderingContext2D, b: Block) {
  const top = b.y + b.h
  const rise = b.rise ?? 0
  ctx.beginPath()
  ctx.moveTo(b.x, b.y)
  ctx.lineTo(b.x + b.w, b.y)
  ctx.lineTo(b.x + b.w, top + rise)
  ctx.lineTo(b.x, top)
  ctx.closePath()
}

function drawBlock(ctx: CanvasRenderingContext2D, solid: Solid, b: Block, fill?: string) {
  if (fill) {
    if (solid.surface === 'expected' || !solid.collider.isEnabled()) return
    ctx.fillStyle = fill
    blockOutline(ctx, b)
    ctx.fill()
    return
  }
  const style = SURFACES[solid.surface]
  const top = b.y + b.h
  const rise = b.rise ?? 0
  if (solid.surface === 'percept' && !solid.collider.isEnabled()) {
    ctx.fillStyle = 'rgba(160,140,210,0.12)'
    blockOutline(ctx, b)
    ctx.fill()
    ctx.setLineDash([0.15, 0.12])
    ctx.strokeStyle = 'rgba(224,212,255,0.6)'
    ctx.lineWidth = 0.03
    ctx.stroke()
    ctx.setLineDash([])
    return
  }
  ctx.fillStyle = style.color
  blockOutline(ctx, b)
  ctx.fill()
  ctx.strokeStyle = style.edge
  ctx.lineWidth = 0.045
  ctx.beginPath()
  ctx.moveTo(b.x, top - 0.025)
  ctx.lineTo(b.x + b.w, top + rise - 0.025)
  ctx.stroke()
  if (solid.surface === 'thorns') {
    ctx.fillStyle = style.edge
    ctx.beginPath()
    for (let dx = 0.08; dx < b.w - 0.05; dx += 0.16) {
      const y = top + (rise * dx) / b.w
      ctx.moveTo(dx + b.x - 0.05, y)
      ctx.lineTo(dx + b.x + 0.02 * Math.sin(dx * 7), y + 0.22 + 0.06 * Math.sin(dx * 13))
      ctx.lineTo(dx + b.x + 0.05, y)
    }
    ctx.fill()
    return
  }
  if (solid.surface === 'lodestone') {
    ctx.strokeStyle = 'rgba(201,166,232,0.35)'
    ctx.lineWidth = 0.03
    ctx.beginPath()
    for (let dy = 0.2; dy < b.h; dy += 0.3) {
      ctx.moveTo(b.x + 0.05, b.y + dy)
      ctx.lineTo(b.x + b.w - 0.05, b.y + dy)
    }
    ctx.stroke()
    return
  }
  if (solid.surface === 'expected' || solid.surface === 'remains') return
  // Fine hatch marks follow the cut edge of the rock.
  ctx.strokeStyle = 'rgba(203,222,208,.21)'
  ctx.lineWidth = 0.014
  ctx.beginPath()
  for (let dx = 0.12; dx < b.w - 0.1; dx += 0.15) {
    const y = top + (rise * dx) / b.w - 0.08
    ctx.moveTo(b.x + dx, y)
    ctx.lineTo(b.x + dx - 0.085, y - 0.13)
  }
  ctx.stroke()
}

function drawDisc(ctx: CanvasRenderingContext2D, d: Disc, fill?: string) {
  if (fill) {
    ctx.fillStyle = fill
    ctx.beginPath()
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2)
    ctx.fill()
    return
  }
  ctx.strokeStyle = 'rgba(255,220,140,0.18)'
  ctx.lineWidth = 0.03
  ctx.setLineDash([0.2, 0.25])
  ctx.beginPath()
  ctx.arc(d.x, d.y, d.field, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])
  const g = ctx.createRadialGradient(d.x, d.y, d.r * 0.2, d.x, d.y, d.r)
  g.addColorStop(0, '#ffe7a8')
  g.addColorStop(1, '#c47a2c')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#ffe2a0'
  ctx.lineWidth = 0.045
  ctx.stroke()
}

export function drawFlags(ctx: CanvasRenderingContext2D, game: Game, fill?: string) {
  for (const flag of game.level.flags) {
    const f = game.world.toScreen(flag)
    ctx.strokeStyle = fill ?? '#ddd'
    ctx.lineWidth = 0.06
    ctx.beginPath()
    ctx.moveTo(f.x, f.y)
    ctx.lineTo(f.x, f.y + 1.6)
    ctx.stroke()
    ctx.fillStyle = fill ?? '#f0c040'
    ctx.beginPath()
    ctx.moveTo(f.x, f.y + 1.6)
    ctx.lineTo(f.x + 0.8, f.y + 1.35)
    ctx.lineTo(f.x, f.y + 1.1)
    ctx.fill()
  }
}

const LIMB_WIDTH = 0.09
const OUTLINE_WIDTH = 0.03

export function drawMidge(ctx: CanvasRenderingContext2D, midge: Midge, palette: Palette) {
  const { character, limbs, idle } = midge
  for (const limb of limbs.limbs) if (limb.side === 'far') drawLimb(ctx, limb, palette.farSkin, palette.outline)

  const p = character.body.translation()
  const r = TORSO_RADIUS
  const half = TORSO_HALF_HEIGHT
  ctx.save()
  ctx.translate(p.x, p.y)
  ctx.rotate(character.body.rotation())
  ctx.fillStyle = palette.skin
  ctx.beginPath()
  ctx.arc(0, half, r, 0, Math.PI)
  ctx.arc(0, -half, r, Math.PI, Math.PI * 2)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = palette.outline
  ctx.lineWidth = OUTLINE_WIDTH
  ctx.stroke()
  ctx.restore()
  if (palette.face) drawFace(ctx, character, limbs.facing, idle)

  for (const limb of limbs.limbs) if (limb.side === 'near') drawLimb(ctx, limb, palette.skin, palette.outline)
}

function drawLimb(ctx: CanvasRenderingContext2D, limb: Limb, color: string, outline: string) {
  const [a, b, c] = limb.points
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(a.pos.x, a.pos.y)
  ctx.lineTo(b.pos.x, b.pos.y)
  ctx.lineTo(c.pos.x, c.pos.y)
  ctx.strokeStyle = outline
  ctx.lineWidth = LIMB_WIDTH + OUTLINE_WIDTH * 2
  ctx.stroke()
  ctx.strokeStyle = color
  ctx.lineWidth = LIMB_WIDTH
  ctx.stroke()
}

// Eyes sit towards the facing side; pupils look where the character is going,
// in screen space, so they keep looking the right way as the body tumbles.
// Standing idle, they look around relative to the body instead. Limp, they
// close.
function drawFace(ctx: CanvasRenderingContext2D, character: Character, facing: number, idle: Idle) {
  const look = idle.look ? rotate(idle.look, character.body.rotation()) : travelLook(character)
  const rotation = character.body.rotation()
  const open = character.limp ? 0.1 : idle.eyeOpen
  for (const dx of [0.02, 0.13]) {
    const eye = toScreen(character, { x: facing * dx, y: 0.2 })
    // At rest the pupils sit towards the facing side, turning with the body.
    const pupil = toScreen(character, { x: facing * (dx + 0.012), y: 0.2 })
    ctx.fillStyle = '#fff'
    ctx.strokeStyle = '#2a2a2a'
    ctx.lineWidth = 0.012
    ctx.beginPath()
    ctx.ellipse(eye.x, eye.y, 0.055, 0.055 * open, rotation, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    if (open < 0.5) continue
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
