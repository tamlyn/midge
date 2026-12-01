import type { Game } from './game'
import type { Sky } from './level'
import type { View } from './view'
import type { World } from './world'

interface SkyPalette {
  top: string
  middle: string
  bottom: string
  sun: string
  ridges: [string, string, string]
}

const SKIES: Record<Exclude<Sky, 'lift'>, SkyPalette> = {
  day: { top: '#182c40', middle: '#789e9c', bottom: '#cbb599', sun: '#f3d5ae', ridges: ['#779493', '#50787a', '#33575e'] },
  dusk: { top: '#392c49', middle: '#c47b6a', bottom: '#cbb599', sun: '#ffd4a3', ridges: ['#99717b', '#725668', '#43394f'] },
  night: { top: '#070b14', middle: '#1b2a3d', bottom: '#40506a', sun: '#dfe6f0', ridges: ['#2b3a4f', '#1f2c3d', '#141e2b'] },
  storm: { top: '#2b333d', middle: '#5d6a75', bottom: '#8a8f8c', sun: '#c9ccc8', ridges: ['#5c6b70', '#47555b', '#323e44'] },
  dawn: { top: '#5d7fb0', middle: '#f2b89a', bottom: '#fbe7c6', sun: '#fff4d6', ridges: ['#c9a3a7', '#a5838f', '#7b6577'] },
  cosmos: { top: '#05070f', middle: '#18203a', bottom: '#3a3150', sun: '#ffe7a8', ridges: ['#2a2742', '#201d35', '#171428'] },
}

// Everything drawn behind the level's solids.
export function drawScenery(view: View, game: Game) {
  const sky = game.level.sky ?? 'day'
  if (sky === 'lift') drawLiftWall(view, game.world)
  else drawLandscape(view, game.world, SKIES[sky])
  drawZones(view.ctx, game)
}

// Distant ridges shift by different fractions of the pan. All scenery is
// sampled in metres so resizing the canvas preserves the landscape.
function drawLandscape(view: View, world: World, sky: SkyPalette) {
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
