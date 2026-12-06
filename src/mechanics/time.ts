import type { Game } from '../game'
import type { Mechanic } from '.'

// Time is where the screen is: the level's time is the x of the screen
// centre, in level coordinates, so a mover's track is keyed by how far along
// the player has panned. Midge keeps her own time.
export class Clockwork implements Mechanic {
  constructor(game: Game) {
    game.world.clock = (offset) => -offset.x
  }
}
