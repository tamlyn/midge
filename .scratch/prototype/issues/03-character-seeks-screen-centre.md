# 03: Character seeks the screen centre

**What to build:** The character now has a will: it walks towards the screen centre along the ground (horizontal relative to gravity) and steps up small ledges, but never jumps by itself. Panning while grounded becomes a treadmill: the floor drags the character and it walks back, which is how it travels through the world. Panning faster than it can walk drags it away. Rendering is still just the pill. See `.scratch/prototype/design.md`.

**Blocked by:** 01 (Pan the world on desktop)

**Status:** ready-for-agent

- [ ] Walking is computed relative to the current gravity direction, not screen axes, so it keeps working once tilt exists
- [ ] Walking only happens when grounded; no air control
- [ ] Character comes to rest at the centre without oscillating
- [ ] Steps up ledges up to a tunable height (around knee height); taller obstacles block it
- [ ] Walk speed, acceleration and step height are tuning parameters (if 02 is done, expose them in the panel)
- [ ] Panning slowly carries the character across the room by treadmill walking
