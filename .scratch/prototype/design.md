# Prototype design

**Midge** is a 2D physics platformer where the player controls the **world**, not the character. Midge, the character, tries to stay in the centre of the screen on its own; the player pans the world, tilts the phone to change gravity, and flicks the phone to throw the character.

This is a throwaway prototype to find out whether the core interaction is fun. Animation quality is considered key to that.

## Out of scope (for now)

Pinch zoom, two-finger rotate, loose dynamic objects (crates), iOS, audio, art assets, level editor, level select.

## Platform and stack

- Vite + TypeScript + Rapier 2D (`@dimforge/rapier2d-compat`), rendered with plain Canvas 2D. No game framework.
- **Android Chrome only.** The title screen's tap requests fullscreen and locks orientation to whichever landscape the phone is already in, so turning the phone upside down tips the world rather than flipping the screen (Screen Orientation API only works in fullscreen). A page can't force landscape before that, so in portrait the title screen asks the player to turn the phone and ignores taps. Android needs no motion permission prompt.
- Phone testing via USB port forwarding (`chrome://inspect` or `adb reverse tcp:5173 tcp:5173`) so the phone loads `http://localhost:5173`, which is a secure context. No certificates.
- Desktop emulation of every phone input: mouse drag = pan, arrow keys = tilt (gravity direction), space = flick.
- lil-gui tuning panel behind a small corner button; values persist to localStorage.

## Frame of reference

- **The screen is the physics frame.** The level geometry is a single kinematic rigid body (the **world**). The character is a dynamic body pushed only by the world and gravity. The screen edges never touch the character.
- **Pan:** one-finger drag moves the world 1:1 with the finger. The world is moved by setting its velocity (not teleporting) and the character uses CCD, so fast swipes don't tunnel walls through it. Release momentum (glide with friction, stopped by a new touch) is a tuning toggle to evaluate.
- Because the world is one rigid body, nothing can crush the character.
- **Gravity:** real-world gravity from the accelerometer, projected onto the screen plane. Use only the direction; magnitude is constant. Near flat (small in-plane component) keep the last direction. The world stays fixed to the screen, so rotating the phone rotates the world relative to gravity.
- **Flick:** phone linear acceleration (gravity removed) is applied to the character as an inertial pseudo-force `-m·a·gain`, low-pass filtered, with a dead zone and a clamp. Moving the phone up then stopping throws the character up; dropping the phone fast leaves it briefly hanging.
- No limit at the level's edges; the void is just empty.
- **Air is still relative to the screen, not the world.** Quadratic drag gives the character a top speed, and airborne speed is clipped to it. This is deliberately unphysical: at the character's on-screen scale, ordinary thumb swipes move the world at 20–40 m/s, and a pan that stops dead would otherwise launch it far off-screen. It also keeps "pan under it while it's in the air" working.

## Character

- **Physics:** a single capsule body kept upright by a capped spring-damper torque towards "up" (opposite gravity). Large disturbances can overcome it, knocking the character flat; it then gets up as the torque ramps back.
- **Behaviour:** seeks the screen centre only. Walks horizontally (relative to gravity) towards it, steps up small ledges, never jumps on its own. Doesn't seek while knocked down.
- **Size:** height = 1/6 of the screen's short side.
- **Look:** pill body, simple face with eyes that look where it's heading, two arms and two legs.
- **Idle:** blinks all the time. Standing still for a moment, Midge glances around and shifts weight from foot to foot by leaning the upright torque's target a few degrees, which the arms counter-balance.
- **Limbs** are visual-only verlet/spring chains rooted on the body. They collide with level terrain but never exert force on the body. Muscle forces pull them towards pose targets:
  - standing: arms hang loose and counter-balance the body's lean
  - walking: legs step to foot targets, arms counter-swing
  - airborne: muscles near zero so limbs flail; legs reach for ground when it's approaching
  - landing: knees bend to absorb impact
- **Stumble:** foot placement uses the capture point (where the body must step to stop falling, from velocity and height), producing multi-step staggers when the ground lurches.

## Rules

- **Lose:** character fully off-screen while a fast countdown from 9 to 0 (about 1.2 s) runs beside an arrow at the screen edge that points to it. Restart the room instantly.
- **Win:** every Midge standing still by a flag of her own for half a second shows "Done" (falling past it or landing in a heap doesn't count); tap for the next level. Where Midge can't stand (fleeing, weightless), touching the flag is enough. After the last level it starts again from the first. The current level is saved in localStorage.
- **Hurt:** some mechanics (thorns, gadflies, rain) hurt Midge; she lies limp for a moment and the level restarts.

## Levels

Hand-written TypeScript data: axis-aligned blocks, round sun-stones, gravity zones, moving blocks on tracks, and one flag per Midge. Flags always stand on upright floors. Each level is a thought experiment introducing one idea (see `IDEAS.md`), grouped into chapters. A level's idea beyond the basic rules lives in its own mechanic module, which hooks in before and after each physics step, draws behind or in front of Midge, and can decide gravity, take part of a pan, or move Midge into the level's frame. Level data only chooses mechanics; nothing else checks which level it is. Gravity is applied to each Midge separately, so it can vary with where she is.

## Known risks

- Procedural limbs carry the fun and will need the most tuning.
- Real-device motion sensor noise.
- iOS will need a Capacitor wrapper (web pages can't lock landscape there).
