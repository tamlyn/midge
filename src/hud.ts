import type { Character } from './character'
import type { Game } from './game'
import { clamp } from './vec'
import type { View } from './view'

const ARROW_INSET = 0.5
const ARROW_SIZE = 0.35
const COUNTDOWN_INSET = 0.9
// The opening quote holds, then fades.
const QUOTE_HOLD = 6
const QUOTE_FADE = 1.5

function hudTransform(view: View) {
  const dpr = view.canvas.width / view.width
  view.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
}

export function drawLevelName(view: View, name: string) {
  const { ctx } = view
  ctx.save()
  hudTransform(view)
  ctx.fillStyle = '#fff1dd'
  ctx.font = '20px Georgia, serif'
  ctx.textBaseline = 'top'
  ctx.fillText(name, 16, 16)
  ctx.restore()
}

export function drawQuote(view: View, game: Game) {
  const quote = game.level.quote
  if (!quote) return
  const alpha = clamp(1 - (game.elapsed - QUOTE_HOLD) / QUOTE_FADE, 0, 1)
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

export function drawTint(view: View, color: string) {
  const { ctx } = view
  ctx.save()
  hudTransform(view)
  ctx.fillStyle = color
  ctx.fillRect(0, 0, view.width, view.height)
  ctx.restore()
}

// Points from the screen edge towards the character, with the countdown to the
// level restarting just inside it.
export function drawOffscreenArrow(view: View, character: Character, countdown: number | null) {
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
    view.width / 2 + at.x * view.pixelsPerMeter,
    view.height / 2 - at.y * view.pixelsPerMeter,
  )
  ctx.restore()
}

export function drawMessage(view: View, title: string, subtitle: string) {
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
