import { TORSO_HALF_HEIGHT, TORSO_RADIUS, type Character } from './character'
import { isOffscreen, type Game, type Midge } from './game'
import type { Idle } from './idle'
import { SURFACES, type Block, type Disc } from './level'
import { toScreen, type Limb } from './limbs'
import { OUTRO_DELAY } from './mechanics/waking'
import type { View } from './view'
import type { Solid, World } from './world'

const ARROW_INSET = 0.5
const ARROW_SIZE = 0.35
const COUNTDOWN_INSET = 0.9
// The opening quote holds, then fades.
const QUOTE_HOLD = 6
const QUOTE_FADE = 1.5

export interface Palette {
  skin: string
  farSkin: string
  outline: string
  face: boolean
}

const NORMAL: Palette = { skin: '#f2efe6', farSkin: '#b9b5ab', outline: '#1d2230', face: true }
export const SILHOUETTE: Palette = { skin: '#120806', farSkin: '#120806', outline: '#120806', face: false }

interface Sky {
  top: string
  middle: string
  bottom: string
  sun: string
  ridges: [string, string, string]
}

const SKIES: Record<string, Sky> = {
  day: { top: '#182c40', middle: '#789e9c', bottom: '#cbb599', sun: '#f3d5ae', ridges: ['#779493', '#50787a', '#33575e'] },
  dusk: { top: '#392c49', middle: '#c47b6a', bottom: '#cbb599', sun: '#ffd4a3', ridges: ['#99717b', '#725668', '#43394f'] },
  night: { top: '#070b14', middle: '#1b2a3d', bottom: '#40506a', sun: '#dfe6f0', ridges: ['#2b3a4f', '#1f2c3d', '#141e2b'] },
  storm: { top: '#2b333d', middle: '#5d6a75', bottom: '#8a8f8c', sun: '#c9ccc8', ridges: ['#5c6b70', '#47555b', '#323e44'] },
  dawn: { top: '#5d7fb0', middle: '#f2b89a', bottom: '#fbe7c6', sun: '#fff4d6', ridges: ['#c9a3a7', '#a5838f', '#7b6577'] },
  cosmos: { top: '#05070f', middle: '#18203a', bottom: '#3a3150', sun: '#ffe7a8', ridges: ['#2a2742', '#201d35', '#171428'] },
}

function skyFor(game: Game): Sky {
  const { rule, cloud, chapter } = game.level
  if (rule === 'flee') return SKIES.dusk
  if (rule === 'waking') return SKIES.dawn
  if (rule === 'dark') return SKIES.night
  if (cloud) return SKIES.storm
  if (chapter === 'Natural places' && game.level.discs) return SKIES.cosmos
  return SKIES.day
}

export function render(view: View, game: Game, levelIndex: number, levelCount: number) {
  const { ctx } = view
  const { world } = game
  view.begin()

  if (game.level.rule === 'freefall') drawLiftWall(view, world)
  else drawLandscape(view, world, skyFor(game))
  drawZones(ctx, game)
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
    const delay = game.level.rule === 'waking' ? OUTRO_DELAY : 0
    if (game.statusTime < delay) return
    const outro = game.level.outro
    if (levelIndex < levelCount - 1) drawMessage(view, outro ?? 'Done', 'Tap for the next level')
    else drawMessage(view, outro ?? 'All done!', 'Tap to start again from the cave')
  }
}

function hudTransform(view: View) {
  const dpr = view.canvas.width / view.width
  view.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
}

function drawLevelName(view: View, name: string) {
  const { ctx } = view
  ctx.save()
  hudTransform(view)
  ctx.fillStyle = '#fff1dd'
  ctx.font = '20px Georgia, serif'
  ctx.textBaseline = 'top'
  ctx.fillText(name, 16, 16)
  ctx.restore()
}

function drawQuote(view: View, game: Game) {
  const quote = game.level.quote
  if (!quote) return
  const alpha = Math.min(1, Math.max(0, 1 - (game.elapsed - QUOTE_HOLD) / QUOTE_FADE))
  if (alpha <= 0) return
  const { ctx } = view
  ctx.save()
  hudTransform(view)
  ctx.globalAlpha = alpha
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  ctx.fillStyle = 'rgba(16,24,34,0.55)'
  const width = Math.min(view.width - 40, 720)
  ctx.font = 'italic 19px Georgia, serif'
  const lines = wrap(ctx, `“${quote.text}”`, width - 32)
  const height = lines.length * 25 + 40
  ctx.fillRect((view.width - width) / 2, 52, width, height)
  ctx.fillStyle = '#fff1dd'
  lines.forEach((line, i) => ctx.fillText(line, view.width / 2, 64 + i * 25))
  ctx.font = '14px Georgia, serif'
  ctx.fillStyle = '#d7c79e'
  ctx.fillText(`— ${quote.by}`, view.width / 2, 66 + lines.length * 25)
  ctx.restore()
}

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (ctx.measureText(next).width > width && line) {
      lines.push(line)
      line = word
    } else {
      line = next
    }
  }
  lines.push(line)
  return lines
}

function drawTint(view: View, colour: string) {
  const { ctx } = view
  ctx.save()
  hudTransform(view)
  ctx.fillStyle = colour
  ctx.fillRect(0, 0, view.width, view.height)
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
  ctx.save()
  hudTransform(view)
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
  ctx.save()
  hudTransform(view)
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
function drawLandscape(view: View, world: World, sky: Sky) {
  const { ctx, halfExtents: h } = view
  const o = world.offset
  const gradient = ctx.createLinearGradient(0, h.y, 0, -h.y)
  gradient.addColorStop(0, sky.top)
  gradient.addColorStop(0.7, sky.middle)
  gradient.addColorStop(1, sky.bottom)
  ctx.fillStyle = gradient
  ctx.fillRect(-h.x, -h.y, h.x * 2, h.y * 2)
  ctx.save()
  ctx.translate(h.x * 0.52 + o.x * 0.018, h.y * 0.53 + o.y * 0.018)
  ctx.fillStyle = sky.sun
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
    ctx.fillStyle = sky.ridges[layer]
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

// Inside the sealed lift there's no horizon, only panels fixed to the lift.
function drawLiftWall(view: View, world: World) {
  const { ctx, halfExtents: h } = view
  const o = world.offset
  ctx.fillStyle = '#2c3238'
  ctx.fillRect(-h.x, -h.y, h.x * 2, h.y * 2)
  const panel = 2
  ctx.strokeStyle = '#3c444c'
  ctx.lineWidth = 0.04
  ctx.beginPath()
  for (let x = Math.floor((-h.x - o.x) / panel) * panel; x < h.x - o.x; x += panel) {
    ctx.moveTo(x + o.x, -h.y)
    ctx.lineTo(x + o.x, h.y)
  }
  for (let y = Math.floor((-h.y - o.y) / panel) * panel; y < h.y - o.y; y += panel) {
    ctx.moveTo(-h.x, y + o.y)
    ctx.lineTo(h.x, y + o.y)
  }
  ctx.stroke()
  ctx.fillStyle = '#4a535c'
  for (let x = Math.floor((-h.x - o.x) / panel) * panel; x < h.x - o.x; x += panel) {
    for (let y = Math.floor((-h.y - o.y) / panel) * panel; y < h.y - o.y; y += panel) {
      ctx.beginPath()
      ctx.arc(x + o.x + 0.15, y + o.y + 0.15, 0.04, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

// Regions with their own down, with chevrons pointing down them.
function drawZones(ctx: CanvasRenderingContext2D, game: Game) {
  for (const z of game.level.zones ?? []) {
    const p = game.world.toScreen(z)
    ctx.fillStyle = 'rgba(201,166,232,0.12)'
    ctx.fillRect(p.x, p.y, z.w, z.h)
    ctx.strokeStyle = 'rgba(201,166,232,0.35)'
    ctx.lineWidth = 0.035
    ctx.beginPath()
    const side = { x: -z.down.y * 0.15, y: z.down.x * 0.15 }
    for (let x = p.x + 0.6; x < p.x + z.w - 0.3; x += 1.2) {
      for (let y = p.y + 0.6; y < p.y + z.h - 0.3; y += 1.2) {
        ctx.moveTo(x - z.down.x * 0.12 + side.x, y - z.down.y * 0.12 + side.y)
        ctx.lineTo(x + z.down.x * 0.12, y + z.down.y * 0.12)
        ctx.lineTo(x - z.down.x * 0.12 - side.x, y - z.down.y * 0.12 - side.y)
      }
    }
    ctx.stroke()
  }
}

// Draws the level's solids where their bodies are, or every one in a single
// colour when `fill` is given.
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
  ctx.fillStyle = style.colour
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

function drawLimb(ctx: CanvasRenderingContext2D, limb: Limb, colour: string, outline: string) {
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
  ctx.strokeStyle = colour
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
