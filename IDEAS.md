# Midge

Midge walks towards the middle of the screen and the player moves the world under her. She never chooses where she goes; the player never touches her. Every idea here plays with one of the four things that make that unusual:

1. **Two frames.** Midge and the air belong to the screen. The level has its own frame.
2. **The screen is an observer.** Its edge is the limit of what exists, and leaving it kills Midge.
3. **The player's body is in the physics.** Gravity and the phone's acceleration are real.
4. **Midge has a will the player doesn't control.** The player only controls her circumstances.

On some levels Midge is cautious: she won't walk off an edge unless there's ground within a hop below. A lurch, a slide or a throw can still take her over.

An idea that doesn't use one of these is a generic platformer mechanic. Leave it out.

## Levels

### The cave
- **Intro.** Everything is a silhouette on a firelit wall until Midge walks out of the cave mouth into colour. It teaches panning.

### Panning, throwing and tilting
- **Follow Midge to Upside down.** The original levels: panning, gaps, throws, ice, tilting.
- **Her own weather.** A rain cloud fixed to the screen drifts after Midge. Panning can't escape it; roofs in the level can come between them, and a fast pan drags her out from under it for a moment. Soaked through, she sits down and won't go on.
- **Grand tour.**

### Strange gravity
- **Contrary.** Midge flees the screen centre, which is unstable: to drive her one way the screen has to stay behind her, and to turn her it has to get past her. The path zigzags down so she has to be turned twice, then ends with ice and a gap where the far side has to be dragged under her.
- **Lodestones.** Zones with their own down. One turns a ceiling into a floor over a pit, one lets Midge walk up a cliff face and tip over the top, and one makes her fall sideways across a chasm.
- **Little worlds.** Round stones pull Midge towards their centres. She can walk all the way round one; getting to the next takes a throw and a pan.
- **Weightless.** Midge shares the lift's frame, so panning only moves the view. A bump of the phone is a push and an equal stop, so taken literally it only displaces her, and in practice whichever half the sensor caught better won, sending her either way. Instead the start of a bump gives her a fixed kick the other way and the rest is ignored.

### Seeing
- **The look.** While a watcher's gaze reaches her, Midge goes limp. On ice, panning slides the ragdoll through the gaze.
- **In the dark.** Dark, except where Midge's hands and feet have touched the level, fading after a few seconds. Throws make her limbs find walls and ceilings. She's cautious, so she stops at a drop she can't see and her feet light up its edge, rather than walking off it and leaving the player to remember where it was.

### Time
- **Echoes.** Resting on mint stone leaves a ledge fixed to the screen for a few seconds, so while it lasts the level can be panned any distance under her. The gaps are 10 m or more, too wide to cross any other way, and anything standing in a gap would knock her off, so the pan has to thread the level past her: down to take a pillar under her feet, up to take a hanging wall over her head.
- **Clockwork** and **Pendulum.** Time is where the screen is: every moving part's track is keyed by the screen centre's x, so panning back winds the level back, as in Braid. Midge keeps her own time. She won't walk off an edge with nothing to hop down to, so she can be parked at one while the screen goes ahead or back to open a gate, dock a ferry or raise a lift. With a slow, steady pan her x is about the level's time, so each obstacle only bites if it's in the wrong state when she reaches it: gates that open once the screen is past them and close again if it goes too far, a pillar that rises if the screen runs ahead, a ferry that repeats every 8 m of panning.

### Stepping stones
- **Stepping stones.** Each lost attempt leaves a 0.4 m stone where Midge last stood. Walking her to the foot of a step and panning her off screen builds a step for the next one. Every riser is 0.8 m, so each takes exactly one stone: one loss for the first climb, three for the terraces after it.

### Other centres
- **Two of her.** A transporter pad makes a second Midge on an upper track. Both seek the same screen centre, the tracks' gaps are offset, and each needs a flag of her own.
- **Bells.** Touching a bell makes Midge follow it instead of the screen while it rings. Bells hang on ferries, so the ride is safe only while it rings, and when she touches it decides when the ringing stops.

## Not built

- **An anchor** that ties Midge to the world's frame. Standing on the ground she already shares it, so the anchor would only matter in the air, where moving the world under her and throwing her across it already amount to the same thing. Weightless uses the world frame where it means something.
- **Two infinities** needs pinch zoom, which is out of scope.
- **A shadow room**, where only shadows are visible and moving the light changes their size.
- **The spinning blade**, harmless if the player carries Midge round with it.
- **The hawk** fixed to the screen. Her own weather covers the same idea with rain.

## Dropped after playtesting

- **Thorns** that hurt only at speed. It wasn't obvious what to do, and matching the bed's speed to hers was too fiddly.
- **The gadfly**, an enemy to outrun. Hard, and generic.
- **Violet blocks** solid only while wholly on screen. Midge is always mid-screen, so whatever she walks on is always in view.
- **Expectation**, ground that appears ahead of her as she walks off amber stone.
- **Two equal bells** that freeze her.
- **A butterfly ending** asking whether she's still dreaming.

## Known issues

- Levels are still on the short side.
- Getting hurt by rain restarts the level. The idea was that a hard landing knocks Midge down.
- In the dark shows a glint at the flag, which isn't a place her hands or feet have touched.
- On Bells, the ferry bell is optional: panning to keep the ferry centred keeps her on it.
