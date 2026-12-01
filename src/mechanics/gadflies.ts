import type { Game } from '../game'
import type { Vec } from '../level'
import { distance } from '../vec'
import type { Mechanic } from '.'

// A gadfly notices Midge this close, and gives up once she's this far away.
const WAKE_DISTANCE = 5
const GIVE_UP_DISTANCE = 13
// Faster than Midge can walk, so only flying gets her away.
const CHASE_SPEED = 3.2
const RETURN_SPEED = 1.5
const STING_DISTANCE = 0.45

// Socrates' gadfly: it lives in the level's frame and chases Midge at a speed
// she can't outwalk. In the air, though, she's in the screen's frame, so a
// throw and a fast pan carry her further than it can follow.
export class Gadflies implements Mechanic {
  // A fly can catch her while she stands waiting by the flag.
  readonly winsOnTouch = true
  private readonly flies: { home: Vec; at: Vec; chasing: boolean }[]

  constructor(private readonly game: Game) {
    this.flies = (game.level.gadflies ?? []).map((home) => ({ home, at: { ...home }, chasing: false }))
  }

  after(dt: number) {
    const { world, midges, status } = this.game
    for (const fly of this.flies) {
      const targets = midges.map((m) => ({ m, p: world.toLevel(m.character.position) }))
      const nearest = targets.reduce((a, b) => (distance(a.p, fly.at) < distance(b.p, fly.at) ? a : b))
      const d = distance(nearest.p, fly.at)
      if (status !== 'playing') fly.chasing = false
      else if (d < WAKE_DISTANCE) fly.chasing = true
      else if (d > GIVE_UP_DISTANCE) fly.chasing = false
      const goal = fly.chasing ? nearest.p : fly.home
      const speed = fly.chasing ? CHASE_SPEED : RETURN_SPEED
      const gap = distance(goal, fly.at)
      const step = Math.min(gap, speed * dt)
      if (gap > 0) fly.at = { x: fly.at.x + ((goal.x - fly.at.x) / gap) * step, y: fly.at.y + ((goal.y - fly.at.y) / gap) * step }
      if (fly.chasing && d < STING_DISTANCE) this.game.fail(nearest.m)
    }
  }

  drawFront(ctx: CanvasRenderingContext2D) {
    const t = this.game.elapsed
    this.flies.forEach((fly, i) => {
      const p = this.game.world.toScreen(fly.at)
      const x = p.x + Math.sin(t * 7 + i) * 0.06
      const y = p.y + Math.sin(t * 11 + i * 2) * 0.05
      const flap = Math.abs(Math.sin(t * 40 + i))
      ctx.fillStyle = 'rgba(220,235,255,0.55)'
      ctx.beginPath()
      ctx.ellipse(x - 0.05, y + 0.1, 0.16, 0.06 + 0.06 * flap, -0.5, 0, Math.PI * 2)
      ctx.ellipse(x + 0.05, y + 0.1, 0.16, 0.06 + 0.06 * flap, 0.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = fly.chasing ? '#3b1d1d' : '#1d2230'
      ctx.beginPath()
      ctx.ellipse(x, y, 0.17, 0.1, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#c0392b'
      ctx.beginPath()
      ctx.arc(x + 0.13, y + 0.02, 0.05, 0, Math.PI * 2)
      ctx.fill()
    })
  }
}
