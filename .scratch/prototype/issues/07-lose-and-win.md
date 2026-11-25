# 07: Lose and win

**What to build:** The game has stakes. If the character is entirely off-screen for more than about a second, the room restarts instantly; while it's off-screen an arrow at the screen edge points to it. Touching the goal flag shows "Done" and a tap restarts the room. See `.scratch/prototype/design.md`.

**Blocked by:** 01 (Pan the world on desktop)

**Status:** ready-for-agent

- [ ] Off-screen means the character's whole bounding box is outside the viewport
- [ ] Grace period is tunable (default ~1 s) and resets if the character returns
- [ ] Edge arrow tracks the character's direction while it's off-screen
- [ ] Restart resets the world position and character state without reloading the page
- [ ] Reaching the flag shows "Done"; input other than tap-to-restart is ignored until then
- [ ] A brief excursion off the top of the screen during a throw does not lose the game
