import type { Vec } from '../level'

// Release velocity is measured over this window, so a drag that pauses before
// lifting doesn't fling.
const VELOCITY_WINDOW_MS = 80
const HISTORY_MS = 500

interface Sample {
  t: number
  x: number
  y: number
}

// Tracks a single pointer drag in CSS pixels. Extra pointers are ignored.
//
// Drag positions are kept with their timestamps so the simulation can sample
// the finger's path at each physics step. Without this, ground velocity (and
// so the character's stumbles) would depend on frame and event rates.
export class PanInput {
  onPress = () => {}
  onRelease = (_velocity: Vec) => {}

  private pointerId: number | null = null
  private last: Vec = { x: 0, y: 0 }
  // Cumulative drag offset over time, across all drags.
  private path: Sample[] = [{ t: 0, x: 0, y: 0 }]

  constructor(el: HTMLElement) {
    el.addEventListener('pointerdown', (e) => {
      if (this.pointerId !== null) return
      this.pointerId = e.pointerId
      this.last = { x: e.clientX, y: e.clientY }
      this.record(e.timeStamp, { x: 0, y: 0 })
      el.setPointerCapture(e.pointerId)
      this.onPress()
    })
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.pointerId) return
      for (const p of e.getCoalescedEvents?.() ?? [e]) {
        this.record(p.timeStamp, { x: p.clientX - this.last.x, y: p.clientY - this.last.y })
        this.last = { x: p.clientX, y: p.clientY }
      }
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

  // Cumulative drag offset at time t (ms, same clock as performance.now()),
  // interpolated between samples.
  offsetAt(t: number): Vec {
    const path = this.path
    const lastSample = path[path.length - 1]
    if (t >= lastSample.t) return { x: lastSample.x, y: lastSample.y }
    let i = path.length - 1
    while (i > 0 && path[i - 1].t > t) i--
    if (i === 0) return { x: path[0].x, y: path[0].y }
    const a = path[i - 1]
    const b = path[i]
    const k = b.t === a.t ? 1 : (t - a.t) / (b.t - a.t)
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }
  }

  private record(t: number, delta: Vec) {
    const prev = this.path[this.path.length - 1]
    this.path.push({ t: Math.max(t, prev.t), x: prev.x + delta.x, y: prev.y + delta.y })
    while (this.path.length > 2 && t - this.path[1].t > HISTORY_MS) this.path.shift()
  }

  private releaseVelocity(now: number): Vec {
    const recent = this.path.filter((s) => now - s.t <= VELOCITY_WINDOW_MS)
    if (recent.length < 2) return { x: 0, y: 0 }
    const a = recent[0]
    const b = recent[recent.length - 1]
    const dt = (b.t - a.t) / 1000
    if (dt <= 0) return { x: 0, y: 0 }
    return { x: (b.x - a.x) / dt, y: (b.y - a.y) / dt }
  }
}
