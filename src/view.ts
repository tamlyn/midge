import { CHARACTER_HEIGHT } from './character'
import type { Vec } from './level'

// The character's height is a fixed fraction of the screen's short side, so the
// scale is the same however the phone is held.
const CHARACTER_SCREEN_FRACTION = 1 / 6

export class View {
  readonly canvas: HTMLCanvasElement
  readonly ctx: CanvasRenderingContext2D
  width = 0
  height = 0
  pixelsPerMeter = 1

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')!
    this.resize()
    window.addEventListener('resize', () => this.resize())
  }

  private resize() {
    const dpr = window.devicePixelRatio || 1
    this.width = window.innerWidth
    this.height = window.innerHeight
    this.canvas.width = Math.round(this.width * dpr)
    this.canvas.height = Math.round(this.height * dpr)
    this.pixelsPerMeter =
      (Math.min(this.width, this.height) * CHARACTER_SCREEN_FRACTION) / CHARACTER_HEIGHT
  }

  // Screen pixel movement to physics metres (y up).
  pixelsToMeters(d: Vec): Vec {
    return { x: d.x / this.pixelsPerMeter, y: -d.y / this.pixelsPerMeter }
  }

  // Half the visible area in metres.
  get halfExtents(): Vec {
    return { x: this.width / 2 / this.pixelsPerMeter, y: this.height / 2 / this.pixelsPerMeter }
  }

  // Sets up a transform with the origin at the screen centre, metres, y up.
  begin() {
    const { ctx } = this
    const dpr = this.canvas.width / this.width
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)
    ctx.setTransform(
      dpr * this.pixelsPerMeter,
      0,
      0,
      -dpr * this.pixelsPerMeter,
      (dpr * this.width) / 2,
      (dpr * this.height) / 2,
    )
  }
}
