import type { CharacterState } from '../character'
import type { Game } from '../game'
import { params } from '../params'
import type { Tune } from './tunes'
import { audio, drone, pad, pluck, setWarp } from './voices'

// Midge's will is the beat: every footstep plays a note from the level's
// tune, so the music's tempo is her walking pace. Everything else she does
// (leaving the ground, landing, falling over) gets its own gesture in the
// same chord, over a drone that starts with her first step.
const STEPS_PER_CHORD = 8
// Airborne this long before the harp rises, so small drops and stumbles over
// a step don't set it off.
const RISE_AFTER = 0.15
const LANDING_AFTER = 0.25
// Seconds between soft strums while she stands still.
const IDLE_STRUM = 5
// The off-screen countdown, 9 to 0, as a falling whole-tone scale.
const COUNTDOWN_TOP = 81
// Lowest note the Karplus–Strong bass sounds good at (E1).
const BASS_FLOOR = 28

export class Score {
  private game: Game | null = null
  private tune: Tune | null = null
  private footfalls = 0
  // Carries across restarts so the harmony doesn't jump back to the start.
  private steps = 0
  private droning = false
  private state: CharacterState = 'standing'
  private airTime = 0
  private still = 0
  private countdown: number | null = null
  private won = false

  update(game: Game, dt: number) {
    audio.volume = params.music
    const midge = game.midge
    const c = midge.character
    if (game !== this.game) this.begin(game)
    // While audio is still locked, stay in sync without queuing anything up.
    const playing = audio.running

    const footfalls = midge.limbs.footfalls
    if (footfalls > this.footfalls && playing) this.step()
    this.footfalls = footfalls

    if (c.state !== this.state && playing) {
      if (c.state === 'down') this.fall()
      else if (c.state === 'gettingUp') this.getUp()
      else if (this.state === 'airborne' && this.airTime >= LANDING_AFTER) this.land()
    }
    this.airTime = c.state === 'airborne' ? this.airTime + dt : 0
    if (c.state === 'airborne' && this.airTime >= RISE_AFTER && this.airTime - dt < RISE_AFTER && playing)
      this.rise()
    this.state = c.state

    this.still = c.resting ? this.still + dt : 0
    if (this.still >= IDLE_STRUM) {
      this.still = 0
      if (playing) this.strum(0.08)
    }

    const n = game.countdown(midge)
    if (n !== this.countdown && n !== null && playing) pluck(COUNTDOWN_TOP - (9 - n) * 2, 0.18, 0.9)
    this.setCountdown(n)

    if (game.status === 'won' && !this.won && playing) this.resolve()
    this.won = game.status === 'won'
  }

  // A new attempt, or a new level with its own tune from the top.
  private begin(game: Game) {
    this.game = game
    if (game.level.tune !== this.tune) {
      this.tune = game.level.tune
      this.steps = 0
      if (this.droning) this.retuneDrone()
    }
    this.footfalls = game.midge.limbs.footfalls
    this.state = game.midge.character.state
    this.airTime = 0
    this.still = 0
    this.setCountdown(null)
    this.won = false
  }

  private get chord(): number[] {
    const chords = this.tune!.chords
    return chords[Math.floor(this.steps / STEPS_PER_CHORD) % chords.length]
  }

  // The four notes above the bass.
  private get upper(): number[] {
    return this.chord.slice(2)
  }

  // Bass on one foot, harp on the other.
  private step() {
    const chord = this.chord
    if (this.steps % STEPS_PER_CHORD === 0 || !this.droning) {
      this.droning = true
      this.retuneDrone()
    }
    if (this.steps % 2 === 0) {
      pluck(this.steps % 4 === 0 ? chord[0] : chord[1], 0.4, 0.3)
      if (this.steps % STEPS_PER_CHORD === 0) pad(chord.slice(1), 3, 0.015)
    } else {
      const harp = this.tune!.harp
      pluck(this.upper[harp[(this.steps >> 1) % harp.length]], 0.22, 0.6)
    }
    this.steps++
  }

  private retuneDrone() {
    const chord = this.chord
    drone(deepest(chord[0]), deepest(chord[0]) + 7)
  }

  private rise() {
    const chord = this.chord
    chord.slice(1).forEach((m, i) => pluck(m + 12, 0.14, 0.7, i * 0.07))
    pad(chord.slice(2).map((m) => m + 12), 1.5, 0.02)
  }

  private land() {
    pluck(deepest(this.chord[0]), 0.6, 0.25)
    this.strum(0.2)
  }

  // A dull thud and two notes slumping down.
  private fall() {
    const upper = this.upper
    pluck(deepest(this.chord[0]), 0.45, 0.08)
    pluck(upper[2], 0.15, 0.4, 0.05)
    pluck(upper[0], 0.13, 0.4, 0.16)
  }

  // A quick three-note pick-up.
  private getUp() {
    const upper = this.upper
    ;[upper[0], upper[1], upper[3]].forEach((m, i) => pluck(m, 0.13, 0.6, i * 0.08))
  }

  private strum(velocity: number) {
    this.chord.forEach((m, i) => pluck(m, velocity, 0.5, i * 0.025))
  }

  private resolve() {
    const chord = this.tune!.chords[0]
    chord.forEach((m, i) => pluck(m + 12, 0.18, 0.6, i * 0.06))
    pad(chord, 4, 0.03)
  }

  private setCountdown(n: number | null) {
    if ((n === null) !== (this.countdown === null)) setWarp(n !== null)
    this.countdown = n
  }
}

function deepest(midi: number): number {
  while (midi - 12 >= BASS_FLOOR) midi -= 12
  return midi
}
