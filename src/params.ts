// Every tunable value lives here so the tuning panel can expose them all.
// Units are metres, seconds and radians.
export const params = {
  gravity: 20,

  panSmoothing: 0.04,

  uprightStiffness: 150,
  uprightDamping: 17,
  uprightMaxAccel: 60,

  characterFriction: 0.9,
  worldFriction: 0.9,
}

export type Params = typeof params
