# Character rig specification v1 proposal

Level-2 part rig: separate torso, pelvis, head, upper/lower arms, hands, upper/lower legs, feet, eyes, brows, mouth, hair and clothing overlays. `root → pelvis → torso → neck/head`; arms branch from torso at shoulders, legs from pelvis at hips. Each node references an approved part asset, parent ID, pivot, local translation/rotation/scale, z-layer and rotation limits. Scale is part-level calibration only; animation must not scale the entire character to mimic articulation.

FK composes parent-child 2D transforms in stable topological order. IK uses a deterministic two-bone analytic solution for arm/leg target, clamps reach and limits, records elbow/knee bend direction and falls back to the nearest valid pose. A two-hand grip constrains the primary hand to the prop anchor, then solves the second hand toward its grip point; invalid grip is QC failure, not invisible correction. Props attach to named hand/rig anchors with offset, rotation and z-layer.

Pose evaluation order: base pose → animation blend → keyed joints → IK targets → joint clamps → attachment transforms → facial/viseme track → draw order. Keyframes use explicit frame index, easing ID and values; interpolation is fixed and independent of wall clock. Head, eyes, mouth and both hands can move independently. Rig schema version and compatible asset versions are pinned in scene manifest.

Pilot rig identity: black hair, black shirt with “ยุ้งทำได้”, cargo pants, hiking shoes and backpack. These are requirements; final geometry, proportions and line art require the missing reference images. Rig tests cover FK parent motion, IK reachable/unreachable targets, limits, prop anchoring, two-hand grip, layered outfit swap and deterministic pose at seeked frames.
