import type { Vec } from '../level'

// Release velocity is measured over this window, so a drag that pauses before
// lifting doesn't fling.
const VELOCITY_WINDOW_MS = 80

interface Sample {
  t: number
  x: number
  y: number
}

// Tracks a single pointer drag in CSS pixels. Extra pointers are ignored.
export class PanInput {
  onPress = () => {}
  onRelease = (_velocity: Vec) => {}

  private pointerId: number | null = null
  private last: Vec = { x: 0, y: 0 }
  private pending: Vec = { x: 0, y: 0 }
  private samples: Sample[] = []

  constructor(el: HTMLElement) {
    el.addEventListener('pointerdown', (e) => {
      if (this.pointerId !== null) return
      this.pointerId = e.pointerId
      this.last = { x: e.clientX, y: e.clientY }
      this.samples = [{ t: e.timeStamp, x: e.clientX, y: e.clientY }]
      el.setPointerCapture(e.pointerId)
      this.onPress()
    })
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.pointerId) return
      this.pending.x += e.clientX - this.last.x
      this.pending.y += e.clientY - this.last.y
      this.last = { x: e.clientX, y: e.clientY }
      this.samples.push({ t: e.timeStamp, x: e.clientX, y: e.clientY })
      while (this.samples.length > 2 && e.timeStamp - this.samples[0].t > VELOCITY_WINDOW_MS)
        this.samples.shift()
    })
    el.addEventListener('pointerup', (e) => {
      if (e.pointerId !== this.pointerId) return
      this.pointerId = null
      this.onRelease(this.releaseVelocity(e.timeStamp))
    })
    el.addEventListener('pointercancel', (e) => {
      if (e.pointerId === this.pointerId) this.pointerId = null
    })
  }

  takeDelta(): Vec {
    const d = this.pending
    this.pending = { x: 0, y: 0 }
    return d
  }

  private releaseVelocity(now: number): Vec {
    const recent = this.samples.filter((s) => now - s.t <= VELOCITY_WINDOW_MS)
    if (recent.length < 2) return { x: 0, y: 0 }
    const a = recent[0]
    const b = recent[recent.length - 1]
    const dt = (b.t - a.t) / 1000
    if (dt <= 0) return { x: 0, y: 0 }
    return { x: (b.x - a.x) / dt, y: (b.y - a.y) / dt }
  }
}
