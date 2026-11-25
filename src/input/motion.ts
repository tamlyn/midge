import type { Vec } from '../level'

const KEY_ROTATE_SPEED = Math.PI / 2
// Time constants for smoothing sensor input, in seconds.
const TILT_SMOOTHING = 0.05
const FLICK_SMOOTHING = 0.02
// In-plane gravity (m/s²) below which the phone counts as flat and the last
// direction is kept.
const FLAT_THRESHOLD = 3
// Phone acceleration (m/s²) ignored as hand jitter.
const FLICK_DEAD_ZONE = 3
// The space-bar flick: the phone accelerates upwards, then stops as sharply.
const KEY_FLICK_ACCEL = 30
const KEY_FLICK_PHASE = 0.08

// Reads the phone's motion sensors in screen coordinates (x right, y up), with
// arrow keys standing in for tilt and space for a flick on desktop.
export class MotionInput {
  // The phone's own acceleration (gravity excluded), smoothed and with small
  // movements ignored, in m/s².
  phoneAcceleration: Vec = { x: 0, y: 0 }

  // Angle of the gravity direction, 0 meaning straight down the screen.
  private gravityAngle = 0
  private sensorAngle: number | null = null
  private sensorAcceleration: Vec = { x: 0, y: 0 }
  private keys = { left: false, right: false }
  private keyFlickTime: number | null = null

  constructor() {
    window.addEventListener('devicemotion', (e) => this.onMotion(e))
    window.addEventListener('keydown', (e) => this.onKey(e.key, true))
    window.addEventListener('keyup', (e) => this.onKey(e.key, false))
  }

  // Unit vector pointing down.
  get gravityDirection(): Vec {
    return { x: Math.sin(this.gravityAngle), y: -Math.cos(this.gravityAngle) }
  }

  update(dt: number) {
    // Rotating the phone anticlockwise swings gravity clockwise on screen.
    const keyTurn = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0)
    if (keyTurn) this.gravityAngle += keyTurn * KEY_ROTATE_SPEED * dt

    if (this.sensorAngle !== null) {
      const diff = Math.atan2(
        Math.sin(this.sensorAngle - this.gravityAngle),
        Math.cos(this.sensorAngle - this.gravityAngle),
      )
      const k = 1 - Math.exp(-dt / TILT_SMOOTHING)
      this.gravityAngle += diff * k
    }

    this.updatePhoneAcceleration(dt)
  }

  private updatePhoneAcceleration(dt: number) {
    let raw = this.sensorAcceleration
    if (this.keyFlickTime !== null) {
      const down = this.gravityDirection
      const a = this.keyFlickTime < KEY_FLICK_PHASE ? -KEY_FLICK_ACCEL : KEY_FLICK_ACCEL
      raw = { x: raw.x + down.x * a, y: raw.y + down.y * a }
      this.keyFlickTime += dt
      if (this.keyFlickTime > KEY_FLICK_PHASE * 2) this.keyFlickTime = null
    }

    const magnitude = Math.hypot(raw.x, raw.y)
    const kept = magnitude > FLICK_DEAD_ZONE ? (magnitude - FLICK_DEAD_ZONE) / magnitude : 0
    const k = 1 - Math.exp(-dt / FLICK_SMOOTHING)
    this.phoneAcceleration = {
      x: this.phoneAcceleration.x + (raw.x * kept - this.phoneAcceleration.x) * k,
      y: this.phoneAcceleration.y + (raw.y * kept - this.phoneAcceleration.y) * k,
    }
  }

  private onMotion(e: DeviceMotionEvent) {
    const withGravity = e.accelerationIncludingGravity
    if (withGravity?.x == null || withGravity.y == null) return
    // The sensor reports the reaction to gravity, so negate it. Subtracting
    // linear acceleration keeps flicks from swinging gravity around.
    const linear = e.acceleration
    if (linear?.x != null && linear.y != null)
      this.sensorAcceleration = toScreen({ x: linear.x, y: linear.y })
    const down = toScreen({
      x: -(withGravity.x - (linear?.x ?? 0)),
      y: -(withGravity.y - (linear?.y ?? 0)),
    })
    // Near flat there's too little in-plane gravity to trust its direction.
    if (Math.hypot(down.x, down.y) < FLAT_THRESHOLD) return
    this.sensorAngle = Math.atan2(down.x, -down.y)
  }

  private onKey(key: string, pressed: boolean) {
    if (key === ' ' && pressed && this.keyFlickTime === null) this.keyFlickTime = 0
    if (key === 'ArrowLeft') this.keys.left = pressed
    if (key === 'ArrowRight') this.keys.right = pressed
  }
}

// Device axes are fixed to the phone's natural (portrait) orientation; the
// screen is rotated from that by the orientation angle.
function toScreen(v: Vec): Vec {
  const a = ((screen.orientation?.angle ?? 0) * Math.PI) / 180
  return { x: v.x * Math.cos(a) - v.y * Math.sin(a), y: v.x * Math.sin(a) + v.y * Math.cos(a) }
}
