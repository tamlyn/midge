import type { Vec } from '../level'
import type { Mechanic } from '.'

// Felt push, in m/s², that starts a jolt.
const ONSET = 20
// Speed a jolt gives her.
const KICK = 3
// Long enough to swallow the phone stopping again after a bump.
const REFRACTORY = 0.4

// Weightless: Midge shares the lift's frame, so panning only moves the view,
// and only jolting the phone moves her. She can't settle anywhere, so touching
// a flag is enough.
export class FreeFall implements Mechanic {
  readonly sharesLevelFrame = true
  readonly winsOnTouch = true
  private quiet = 0
  private armed = true

  gravityAt(): Vec {
    return { x: 0, y: 0 }
  }

  // A real bump is a push and then a stop, which cancel out, so whatever
  // drift is left over depends on which half the sensor caught better. Instead,
  // the start of a bump gives her a fixed kick the other way and the rest of it
  // is ignored, so the same bump always sends her the same way.
  jolt(accel: Vec, dt: number): Vec {
    const size = Math.hypot(accel.x, accel.y)
    this.quiet = Math.max(0, this.quiet - dt)
    if (!this.armed) {
      if (this.quiet === 0 && size < ONSET / 2) this.armed = true
      return { x: 0, y: 0 }
    }
    if (size < ONSET) return { x: 0, y: 0 }
    this.armed = false
    this.quiet = REFRACTORY
    const k = KICK / (size * dt)
    return { x: accel.x * k, y: accel.y * k }
  }
}
