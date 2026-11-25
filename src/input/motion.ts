import type { Vec } from '../level'
import { params } from '../params'

const KEY_ROTATE_SPEED = Math.PI / 2

// Reads the phone's motion sensors in screen coordinates (x right, y up), with
// arrow keys standing in for tilt on desktop.
export class MotionInput {
  // Angle of the gravity direction, 0 meaning straight down the screen.
  private gravityAngle = 0
  private sensorAngle: number | null = null
  private keys = { left: false, right: false }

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
      const k = params.tiltSmoothing > 0 ? 1 - Math.exp(-dt / params.tiltSmoothing) : 1
      this.gravityAngle += diff * k
    }
  }

  private onMotion(e: DeviceMotionEvent) {
    const withGravity = e.accelerationIncludingGravity
    if (withGravity?.x == null || withGravity.y == null) return
    // The sensor reports the reaction to gravity, so negate it. Subtracting
    // linear acceleration keeps flicks from swinging gravity around.
    const linear = e.acceleration
    const down = toScreen({
      x: -(withGravity.x - (linear?.x ?? 0)),
      y: -(withGravity.y - (linear?.y ?? 0)),
    })
    // Near flat there's too little in-plane gravity to trust its direction.
    if (Math.hypot(down.x, down.y) < params.tiltFlatThreshold) return
    this.sensorAngle = Math.atan2(down.x, -down.y)
  }

  private onKey(key: string, pressed: boolean) {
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
