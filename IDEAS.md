# Midge

Midge walks towards the middle of the screen and the player moves the world under her. She never chooses where she goes; the player never touches her. Every idea here plays with one of the four things that make that unusual:

1. **Two frames.** Midge and the air belong to the screen. The level has its own frame.
2. **The screen is an observer.** Its edge is the limit of what exists, and leaving it kills Midge.
3. **The player's body is in the physics.** Gravity and the phone's acceleration are real.
4. **Midge has a will the player doesn't control.** The player only controls her circumstances.

An idea that doesn't use one of these is a philosopher's name on a generic mechanic. Leave it out.

## Framing

**Every level is a thought experiment.** A thought experiment is a small setup that tests an intuition, which is also what a good puzzle room is. Each level opens with a line from the thinker it's based on, shown over the level for a few seconds, so players learn the idea by playing rather than reading.

**Through-line: who is moving?** Spinoza imagined a falling stone that, if it could think, would believe it fell freely. Midge believes she's walking where she likes. Epictetus's dichotomy of control is the game's premise rather than a level: the player controls the world, never Midge.

**Undecided: a dream frame.** Midge as a sleepwalker would explain why she walks without choosing, and a dream excuses each world bending the rules differently. The Butterfly ending hints at it without committing to a story.

## Levels

### Plato's cave
- **The cave.** Everything is a silhouette on a firelit wall, with shadow puppets drifting past, until Midge walks out of the cave mouth into colour. Art direction, not a mechanic: it teaches panning.

### Galileo's ship
- **Follow Midge to Upside down.** The original levels: panning, gaps, throws, ice, tilting.
- **Thorns.** Thorns hurt only if Midge meets them fast. Dragging the bed down with a falling Midge, then easing off, lands her softly. Constant-speed panning doesn't help (relative acceleration is what matters), so the gesture has to be a match-then-slow.
- **The gadfly.** Gadflies live in the level's frame and fly faster than Midge walks. Airborne, she's in the screen's air, so a drop or a throw plus a fast pan leaves them behind.
- **Her own weather.** A rain cloud fixed to the screen drifts after Midge. Panning can't escape it; roofs in the level can come between them, and a fast pan drags her out from under it for a moment. Soaked through, she's washed away.
- **Grand tour.**

### Natural places
- **Eccentricity.** Aristotle's fire: Midge flees the screen centre.
- **Lodestones.** Zones with their own down. One turns a ceiling into a floor over a pit, one lets Midge walk up a cliff face and tip over the top, and one makes her fall sideways across a chasm.
- **Copernicus.** Round sun-stones pull Midge towards their centres. She can walk all the way round one; getting to the next takes a throw and a pan.
- **Einstein's lift.** Weightless, Midge shares the lift's frame, so panning only moves the view. Jolting the phone can't give her lasting speed in open air, only displace her, so she has to push off walls.

### To be is to be perceived
- **Esse est percipi.** Violet blocks are solid only while wholly on screen. Bridges must be kept in view; walls vanish when part of them is panned off screen. One wall is taller than the screen, so it's never there at all.
- **The look.** While a watcher's gaze reaches her, Midge goes limp. On ice, panning slides the ragdoll through the gaze.
- **Molyneux.** Dark, except where Midge's hands and feet have touched the level, fading after a few seconds. Throws make her limbs find walls and ceilings.

### Time
- **Duration.** Resting on mint stone leaves a ledge fixed to the screen for a few seconds.
- **Expectation.** Augustine's counterpart to Duration: walking off amber stone makes a ledge ahead, in the level's frame, as long as she expects to keep walking. Faster means further.
- **Block universe.** Vertical drags move the level through time, horizontal ones through space. A ferry, a gate, a falling bridge, a falling rock and a rising step are each passable only at some times, so Midge has to be past one before the clock moves for the next. Dragging diagonally holds a moving part still on screen.

### Sisyphus
- **Sisyphus.** Each lost attempt leaves a stone where Midge last stood. Walking her to the foot of a cliff and panning her off screen builds a step for the next one.

### The self
- **Fission.** A transporter pad makes a second Midge on an upper track. Both seek the same screen centre, the tracks' gaps are offset, and each needs a flag of her own.
- **A borrowed centre.** Touching a bell makes Midge follow it instead of the screen while it rings. Bells hang on ferries, so the ride is safe only while it rings, and when she touches it decides when the ringing stops.
- **Buridan's ass.** Between two equal bells she freezes. A jolt tips her one way; the wrong bell in each room is beyond a pit.

### Zhuangzi's butterfly
- **Butterfly.** A morning walk home. Once she's there, the phone seems to tip, she stumbles, and the game asks whether she's still dreaming.

## Not built

- **Descartes's evil demon** as a late twist, where Midge realises the player is moving her world. It needs the dream frame decided first.
- **Leibniz's anchor**, an item that ties Midge to the world's frame. Standing on the ground she already shares it, so the anchor would only matter in the air, where moving the world under her and throwing her across it already amount to the same thing. Einstein's lift uses the world frame where it means something.
- **Pascal's two infinities** needs pinch zoom, which is out of scope.
- **Plato's shadow room**, where only shadows are visible and moving the light changes their size.
- **The spinning blade**, harmless if the player carries Midge round with it.
- **The hawk** fixed to the screen. Her own weather covers the same idea with rain.

## Known issues

From a review against the earlier version of this file.

**Not done**
- Levels are still on the short side. None of the old ones got longer, and Buridan's ass (about 24 m) and Butterfly (about 30 m) are short too.
- Mind the gap through Upside down, and Grand tour, have no quote.

**Built without being asked for**
- Butterfly commits to an ending before the dream frame, or whether the game wants a story at all, has been decided.
- Getting hurt (thorns, gadflies, rain) restarts the level. The idea was that a hard landing knocks Midge down.
- Molyneux shows a glint at the flag, which isn't a place her hands or feet have touched.
- Thorns quotes Epictetus, who was meant for the premise of the whole game rather than a level.

**Built, but looks wrong**
- Expectation stretches the amber ledge by Midge's speed rather than using the capture point, where she expects to land. Its gaps are also the size of Mind the gap's, so dragging the far bank under her probably crosses them without any ledges.
- On Thorns, carrying on with the drag while she's in the air may land her on safe ground past the beds.
- On A borrowed centre, the ferry bell is optional: panning to keep the ferry centred keeps her on it.
- Sisyphus leaves the stone where she last stood rather than where she was lost. The climb is short (30 m), and the 1.6 m cliffs may be throwable without any stones.
- Buridan's second room rarely freezes her. Bells are compared by horizontal distance only, and she usually lands nearer the left bell.
- On Block universe, a vertical fling glides time as it does space. Before, time stopped as soon as the drag ended.
- Duration's gaps (6.2 m and 8 m, level banks) can probably be crossed by dragging the next bank under her, without any echoes.
- Thorns also prick her if she's knocked down on them, however slowly she landed.
