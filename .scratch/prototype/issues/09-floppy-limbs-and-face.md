# 09: Floppy limbs and face

**What to build:** The character gets two arms, two legs and a face. Limbs are visual-only verlet/spring chains rooted on the body: they swing and flail when the body is jolted or thrown, and collide with level terrain, but never exert force on the body. A weak muscle pull towards a simple standing pose keeps them hanging naturally at rest. Eyes look in the direction the character is moving. See `.scratch/prototype/design.md`.

**Blocked by:** 01 (Pan the world on desktop)

**Status:** ready-for-agent

- [ ] Arms and legs are chains with an elbow/knee joint, simulated separately from Rapier
- [ ] Limb points collide with the level geometry (including while the world is moving) and don't pass through floors or walls
- [ ] Limbs have no effect on the character's physics body
- [ ] Muscle strength per limb is a parameter that later tickets can drive by character state
- [ ] Thrown or yanked, the limbs visibly flail and lag
- [ ] Simple face with eyes that look towards the character's velocity
