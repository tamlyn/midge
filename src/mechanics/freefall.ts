import type { Vec } from '../level'
import type { Mechanic } from '.'

// Einstein's lift: weightless, Midge shares the lift's frame, so panning only
// moves the view. Only accelerating the phone pushes her, and a push needs a
// wall to push off. She can't settle anywhere, so touching a flag is enough.
export class FreeFall implements Mechanic {
  readonly sharesLevelFrame = true
  readonly winsOnTouch = true

  gravityAt(): Vec {
    return { x: 0, y: 0 }
  }
}
