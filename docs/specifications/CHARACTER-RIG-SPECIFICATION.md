# 2.5D character rig specification v2 proposal

Level-2 part rig: separate torso, pelvis, head, upper/lower arms, hands, upper/lower legs, feet, eyes, brows, mouth, hair and clothing overlays. `root → pelvis → torso → neck/head`; arms branch from torso at shoulders, legs from pelvis at hips. Each node references an approved part asset, parent ID, pivot, local translation/rotation/scale, z-layer and rotation limits. Scale is part-level calibration only; animation must not scale the entire character to mimic articulation.

FK composes parent-child 2D transforms in stable topological order. IK uses a deterministic two-bone analytic solution for arm/leg target, clamps reach and limits, records elbow/knee bend direction and falls back to the nearest valid pose. A two-hand grip constrains the primary hand to the prop anchor, then solves the second hand toward its grip point; invalid grip is QC failure, not invisible correction. Props attach to named hand/rig anchors with offset, rotation and z-layer.

Pose evaluation order: base pose → animation blend → keyed joints → IK targets → joint clamps → attachment transforms → facial/viseme track → draw order. Keyframes use explicit frame index, easing ID and values; interpolation is fixed and independent of wall clock. Head, eyes, mouth and both hands can move independently. Rig schema version and compatible asset versions are pinned in scene manifest.

Pilot rig identity: black hair, black shirt with “ยุ้งทำได้”, cargo pants, hiking shoes and backpack. These are requirements; final geometry, proportions and line art require the missing reference images. Rig tests cover FK parent motion, IK reachable/unreachable targets, limits, prop anchoring, two-hand grip, layered outfit swap and deterministic pose at seeked frames.

## 2.5D embedding and deformation

Keep the part hierarchy, FK/IK, facial motion and prop attachment above. Each joint gains explicit local X/Y/Z translation and depth offset; the rig's default action plane remains XY within a 3D world. Parts may be textured meshes with vertex/bone weights so elbows, shoulders and fabric bend locally. Whole-character image stretching is prohibited. Pose order becomes base pose/view → animation blend → keyed joints → IK and limits → weighted vertex deformation → prop attachment → face/visemes → depth/alpha sorting.

Yaw/view changes select an approved front/three-quarter/side asset with compatible pivots and rig anchors. A perspective camera does not make one front view a complete 3D body. Props use named hand anchors with X/Y/Z offsets; two-hand grip and occlusion must pass at the chosen view/depth. Pin rig, mesh topology and view-set versions in the episode manifest. Test pose equality at fixed frame indices, mesh bounds, view switching and front/back hand–prop ordering.
