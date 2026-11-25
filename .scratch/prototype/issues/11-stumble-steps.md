# 11: Stumble steps

**What to build:** When the ground lurches under the character, its legs take corrective steps to where it needs a foot to stop falling, producing a convincing two- or three-step stagger rather than a slide. Uses the capture point (derived from the body's velocity relative to the ground and its height). See `.scratch/prototype/design.md`.

**Blocked by:** 10 (Pose-driven animation)

**Status:** done as part of 10: walking already places steps at the capture point, so stumbles use the same rule

- [ ] A step is triggered when the capture point leaves the area of support between the feet
- [ ] The step targets the capture point projected onto the ground, relative to the moving world
- [ ] A quick pan produces a visible stagger of a few steps that settles
- [ ] Step timing and trigger threshold are tunable
- [ ] Stumble steps coexist with normal walking without the feet fighting
