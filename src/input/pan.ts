import type { Vec } from '../level'

// Tracks a single pointer drag and accumulates its movement in CSS pixels.
export class PanInput {
  private pointerId: number | null = null
  private last: Vec = { x: 0, y: 0 }
  private pending: Vec = { x: 0, y: 0 }

  constructor(el: HTMLElement) {
    el.addEventListener('pointerdown', (e) => {
      if (this.pointerId !== null) return
      this.pointerId = e.pointerId
      this.last = { x: e.clientX, y: e.clientY }
      el.setPointerCapture(e.pointerId)
    })
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.pointerId) return
      this.pending.x += e.clientX - this.last.x
      this.pending.y += e.clientY - this.last.y
      this.last = { x: e.clientX, y: e.clientY }
    })
    const end = (e: PointerEvent) => {
      if (e.pointerId === this.pointerId) this.pointerId = null
    }
    el.addEventListener('pointerup', end)
    el.addEventListener('pointercancel', end)
  }

  takeDelta(): Vec {
    const d = this.pending
    this.pending = { x: 0, y: 0 }
    return d
  }
}
