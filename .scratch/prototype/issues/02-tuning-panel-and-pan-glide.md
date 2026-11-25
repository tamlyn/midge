# 02: Tuning panel and pan glide

**What to build:** A small corner button opens a lil-gui panel for live tuning; values persist across reloads. Its first use is evaluating pan release momentum: with glide enabled, letting go of a drag lets the world keep moving with the release velocity and decelerate; a new touch stops it instantly. Existing physics constants (upright torque strength/cap/damping, friction) are exposed too. See `.scratch/prototype/design.md`.

**Blocked by:** 01 (Pan the world on desktop)

**Status:** ready-for-agent

- [ ] Corner button toggles the panel; panel doesn't intercept pans when hidden
- [ ] Values save to localStorage and load on start; a "reset to defaults" action exists
- [ ] Tuning parameters are declared in one place so later tickets can add their own easily
- [ ] Glide on/off toggle and deceleration rate; default glides about half a screen after a typical fling
- [ ] Pressing during a glide stops the world immediately
