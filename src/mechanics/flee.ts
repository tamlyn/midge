import type { Game } from '../game'
import type { Mechanic } from '.'

// Aristotle's fire: Midge flees the screen centre. She never settles, so
// passing a flag is enough.
export class Flee implements Mechanic {
  readonly winsOnTouch = true

  constructor(private readonly game: Game) {}

  before() {
    for (const m of this.game.midges) m.character.flees = true
  }
}
