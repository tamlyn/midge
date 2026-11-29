# Midge

Midge walks towards the middle of the screen and the player moves the world under her. She never chooses where she goes; the player never touches her. Every idea here plays with one of the four things that make that unusual:

1. **Two frames.** Midge and the air belong to the screen. The level has its own frame.
2. **The screen is an observer.** Its edge is the limit of what exists, and leaving it kills Midge.
3. **The player's body is in the physics.** Gravity and the phone's acceleration are real.
4. **Midge has a will the player doesn't control.** The player only controls her circumstances.

An idea that doesn't use one of these is a philosopher's name on a generic mechanic. Leave it out.

## Framing

**Every level is a thought experiment.** A thought experiment is a small setup that tests an intuition, which is also what a good puzzle room is. Each one opens with a single line from the thinker it's based on (the title screen hint already has room for it), so players learn the idea by playing rather than reading.

**Through-line: who is moving?** Spinoza imagined a falling stone that, if it could think, would believe it fell freely. Midge believes she's walking where she likes. Epictetus's dichotomy of control is the game's premise rather than a level: the player controls the world, never Midge. Late in the game, Descartes's evil demon turns up as a twist: the thing deceiving Midge is the player.

**Undecided: a dream frame.** Midge as a sleepwalker would explain why she walks without choosing, and a dream excuses each world bending the rules differently. It also sets up the Zhuangzi ending below. Decide whether the game wants a story at all before building towards this.

## Playable

- **Galileo's ship · Levels 1–7.** Galileo argued that in a closed cabin below deck you can't tell whether the ship is moving. Drag the ground left and Midge walks right to stay put. The slopes make her effort visible and the parallax ridges give the eye other references for the same drag.
- **Eccentricity · Level 8.** For Aristotle, heavy things seek the centre of the cosmos and light things flee it. Here Midge is fire: she flees the screen centre. The flag counts as soon as she passes it, since asking her to settle would fight the rule. Belongs in the Natural places world.
- **Duration · Level 9.** Bergson-ish. Rest on mint stone and Midge remembers a ledge under her feet, which stays solid at that spot on the screen for four seconds.

## Worlds

### Plato's cave (opening)

The prisoners take shadows on the wall for reality. Level 1 could be drawn entirely in silhouette and end with Midge stepping into colour. This is art direction, not a mechanic, and the current art isn't silhouette-based, so it means restyling the first level. A later room could make it a mechanic: only shadows are visible, and moving the light changes their size so they no longer match the real ground.

### Natural places: Aristotle to Einstein

Gravity that isn't simply "down the screen", with an argument behind each version.

- **Aristotle.** Midge seeking the centre is Aristotle's earth; Eccentricity is fire.
- **Lodestones.** Some surfaces have their own down. Inside a recess lined with lodestone, Midge falls sideways onto its wall; slide the recess away and ordinary gravity takes over.
- **Copernicus.** Gravity points at a sun-stone in the world instead of down the screen. Dragging the world drags "down" with it, so panning also steers gravity and the two inputs merge.
- **Einstein's lift.** A sealed lift in free fall, so Midge floats. Panning does nothing because velocity is relative. Only accelerating the phone moves her, because acceleration isn't. This teaches the flick properly, and the player feels the equivalence principle in their arm.

### To be is to be perceived

- **Berkeley.** Only what's on screen exists. The off-screen countdown already applies this to Midge; extend it to the level. A bridge is solid only while it's fully in view, so Midge and the bridge have to share the screen. A wall exists only while it's being looked at, so you pan away from it to let her through.
- **Sartre's look.** While a watcher can see her, Midge stops being a subject and becomes an object: she goes limp, using the existing knocked-down state. She won't walk, so the player carries the ragdoll past by moving the world under it.
- **Molyneux.** A dark level where the player sees only what Midge's hands and feet have touched, fading after a few seconds. The procedural limbs become her senses: flailing in the air is groping in the dark, and legs reaching for ground light it up.

### Time

- **Block universe.** The level's moving parts (pendulums, falling rocks, a crumbling bridge) are functions of time, and the player drags the world through time as they drag it through space. Midge is the present: she keeps her own time and stays put on both axes. Cheap to build because the parts are kinematic, so scrubbing just means evaluating them at a new time; nothing is recorded. Needs its own input, either a second finger or vertical drag in flat levels. Keep it distinct from *Braid*, where time follows the player's position.
- **Augustine's expectation.** Duration remembers the past. Its counterpart is a ledge that solidifies briefly where Midge expects to land, using the capture point she already computes for stumbling.

### Sisyphus

Camus said "one must imagine Sisyphus happy": the meaning is in the struggle itself. When Midge falls off the screen, her body stays where she was lost and stays solid, so the next Midge can stand on her predecessors. Every failed attempt becomes building material. Set it on a long climb, and cap the number of bodies so it doesn't trivialise the level.

### The self

- **Parfit's fission.** Midge walks through a splitter and becomes two. Both seek the same screen centre but stand in different parts of the world. The player has to keep ground under both at once, and only one can have the middle. Only possible because Midge lives in screen space, and probably the richest puzzle space here. Leave "which one is Midge?" unanswered.
- **Buridan's ass.** Touch a brass bell and Midge seeks the bell instead of the screen centre for as long as it rings. With two identical bells she freezes halfway between them and the player has to break the symmetry. It introduces borrowed centres; later rooms hang a bell from a moving platform.

## Ending: Zhuangzi's butterfly

Zhuangzi dreamt he was a butterfly, woke, and couldn't tell whether he was a man who had dreamt of being a butterfly or a butterfly dreaming of being a man. Midge wakes, then the phone tilts slightly and she stumbles. Is she still dreaming? Only works with the dream frame.

## Familiar mechanics, seen through frames

- **Hazards** hurt by relative speed, not contact. A reed bed bends under a slow landing and knocks Midge down if she hits it hard. A spinning blade is harmless if the player carries her along with it. That tests skill with frames rather than plain avoidance.
- **Enemies in the world's frame** get an imbalance for free. On foot, Midge and a chaser both walk at walking pace relative to the ground. In the air, though, Midge is in the screen's air, so a throw plus a fast pan carries her further than anything can follow. Enemies push players to learn that move.
- **Things in Midge's frame** are rarer. Rain or a hawk fixed to the screen can't be escaped by panning; the player brings cover under them instead.
- **Items** change what Midge wants (bells) or which frame she lives in, never her stats. An anchor that ties her to the world turns panning into plain camera movement. That's Leibniz's shift: move everything and nothing changes.

## Parked

- **Pascal's two infinities.** Midge as a giant among stars, then a speck among grains of sand. Needs pinch zoom, which is out of scope.
