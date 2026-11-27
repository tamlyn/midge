import type { Vec } from './level'

// Midge blinks all the time. Left standing still for a moment, Midge also
// looks around and shifts weight from foot to foot.

const IDLE_DELAY = 0.8
const BLINK_TIME = 0.15
const DOUBLE_BLINK_CHANCE = 0.2
const DOUBLE_BLINK_GAP = 0.25
// Glances often come with a blink, as they do in people.
const BLINK_ON_GLANCE_CHANCE = 0.3
// Time constants for the eyes darting and the body leaning, in seconds.
const GLANCE_SMOOTHING = 0.05
const LEAN_SMOOTHING = 0.6
// Radians either side of upright.
const LEAN = 0.07

// Where the pupils can look, relative to the torso: ahead, either side, up at
// the sky either side, and down at the feet.
const GLANCES: Vec[] = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0.7, y: 0.7 },
  { x: -0.7, y: 0.7 },
  { x: 0, y: -0.7 },
]

export class Idle {
  // 1 when the eyes are open, 0 when shut.
  eyeOpen = 1
  // Where the pupils look relative to the torso, or null when Midge isn't
  // idle and looks where he's going instead.
  look: Vec | null = null
  // Radians from upright that Midge should hold himself at.
  lean = 0

  private restTime = 0
  private blinkTime: number | null = null
  private untilBlink = between(1, 4)
  private untilGlance = 0
  private glance: Vec = { x: 0, y: 0 }
  private untilShift = 0
  private leanTarget = 0

  update(dt: number, resting: boolean) {
    this.restTime = resting ? this.restTime + dt : 0
    const idle = this.restTime > IDLE_DELAY
    this.updateBlink(dt)
    this.updateLook(dt, idle)
    this.updateLean(dt, idle)
  }

  private updateBlink(dt: number) {
    this.untilBlink -= dt
    if (this.untilBlink <= 0) this.blink()
    if (this.blinkTime !== null) {
      this.blinkTime += dt
      if (this.blinkTime > BLINK_TIME) this.blinkTime = null
    }
    // Shuts and opens again.
    this.eyeOpen = this.blinkTime === null ? 1 : Math.abs(1 - (2 * this.blinkTime) / BLINK_TIME)
  }

  private blink() {
    this.blinkTime = 0
    this.untilBlink = Math.random() < DOUBLE_BLINK_CHANCE ? DOUBLE_BLINK_GAP : between(2, 5)
  }

  private updateLook(dt: number, idle: boolean) {
    if (!idle) {
      this.look = null
      this.untilGlance = 0
      return
    }
    this.untilGlance -= dt
    if (this.untilGlance <= 0) {
      this.glance = GLANCES[Math.floor(Math.random() * GLANCES.length)]
      this.untilGlance = between(0.8, 3)
      if (Math.random() < BLINK_ON_GLANCE_CHANCE) this.blink()
    }
    const look = this.look ?? { x: 0, y: 0 }
    const k = 1 - Math.exp(-dt / GLANCE_SMOOTHING)
    this.look = { x: look.x + (this.glance.x - look.x) * k, y: look.y + (this.glance.y - look.y) * k }
  }

  private updateLean(dt: number, idle: boolean) {
    if (idle) {
      this.untilShift -= dt
      if (this.untilShift <= 0) {
        // Mostly swaps feet, sometimes stands square.
        this.leanTarget = Math.random() < 0.25 ? 0 : this.leanTarget > 0 ? -LEAN : LEAN
        this.untilShift = between(1.5, 4)
      }
    } else {
      this.leanTarget = 0
      this.untilShift = 0
    }
    this.lean += (this.leanTarget - this.lean) * (1 - Math.exp(-dt / LEAN_SMOOTHING))
  }
}

function between(min: number, max: number): number {
  return min + Math.random() * (max - min)
}
