# 01: Pan the world on desktop

**What to build:** The first tracer bullet. Open the app in a desktop browser and see the sandbox room drawn on a landscape canvas with a pill-shaped character standing in the middle. Dragging with the mouse moves the world 1:1 with the pointer; floors slide under the character and walls shove it. The character is a single dynamic capsule held upright by a capped spring-damper torque, with gravity pointing down the screen. No walking, limbs or rules yet. See `.scratch/prototype/design.md` for the agreed design.

**Blocked by:** None (can start immediately)

**Status:** done

- [ ] Vite + TypeScript + Rapier 2D project runs with a dev script; canvas fills the window and handles resize
- [ ] Sandbox room authored as TypeScript data: floors, walls, gaps, steps, a tall shaft and a goal flag position (flag only drawn, no behaviour)
- [ ] The level is one kinematic body moved by setting its velocity from pointer drag, so it tracks the pointer 1:1
- [ ] Character uses CCD; a fast drag of a thin wall into it pushes it rather than passing through
- [ ] Character height is 1/6 of the screen's short side; the world is scaled to match
- [ ] Panning a wall into the character pushes it; sliding the floor makes it lurch and the upright torque recovers it
- [ ] Physics runs on a fixed timestep independent of frame rate
