# 08: Knocked down and getting up

**What to build:** Big disturbances (a hard yank of the floor, a bad landing) can knock the character flat. It lies there briefly, not trying to walk, then gets back up as its upright torque ramps back in. This gives the player a moment to rescue it. See `.scratch/prototype/design.md`.

**Blocked by:** 03 (Character seeks the screen centre)

**Status:** ready-for-agent

- [ ] The upright torque is capped so it can be overcome; the character is "down" when its tilt from upright exceeds a threshold
- [ ] While down, the centre-seeking walk is suspended
- [ ] After a tunable delay, the upright torque ramps from weak to full, standing it back up
- [ ] Small stumbles still recover without entering the down state
- [ ] The character exposes its state (e.g. standing, walking, airborne, down, getting up) for the animation tickets to use
