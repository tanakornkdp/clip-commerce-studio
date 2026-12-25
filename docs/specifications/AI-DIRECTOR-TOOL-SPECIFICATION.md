# AI Director tool specification proposal

All tools use one envelope: input `{projectId, revisionId, idempotencyKey, request, actor}`; output `{ok, result?, error?, costTHB, durationMs, auditId, newRevisionId?}`. Validate JSON Schema and role/tool permission before execution. Log redacted inputs/outputs and hashes, timeout, bounded retries (only transient failures), provider usage and cost. Default retry: 0 for mutations unless idempotency is proven, up to 2 for read/provider transient calls with backoff. No code execution, filesystem paths or production source editing through tools.

| Tool group | Functions | Input → output and permission |
| --- | --- | --- |
| Episode/story | `create_episode`, `generate_storyboard` | project/script → versioned episode/storyboard; editor role, generation budget |
| Assets | `search_assets`, `inspect_asset`, `generate_asset`, `validate_asset`, `register_asset` | filter/asset request → approved match or pending asset version; generation requires budget, registration requires approval role |
| Scene | `create_scene`, `set_background`, `add_background_layer`, `set_layer_depth`, `add_character`, `set_character_position`, `set_character_view`, `set_expression`, `attach_prop`, `detach_prop`, `set_camera`, `set_lighting`, `set_shadow`, `set_depth_of_field`, `add_effect` | scene revision + structured 2.5D edit → new draft revision; no mutation of published snapshots |
| Motion | `play_animation`, `create_animation`, `set_joint_keyframes`, `set_ik_target` | rig-compatible motion request → validated timeline revision |
| Audio | `generate_voice`, `generate_lip_sync`, `generate_subtitle` | text/voice profile/timing → versioned media and cue tracks; consent/license/budget checks |
| Review/render | `preview_scene`, `inspect_scene`, `revise_scene`, `estimate_cost`, `render_video` | frozen revision → preview/QC/cost or render job; final render approval required |

Example JSON Schema fragment for `set_joint_keyframes.request`:

```json
{"type":"object","additionalProperties":false,"required":["sceneId","characterInstanceId","joint","frames"],"properties":{"sceneId":{"type":"string","minLength":1},"characterInstanceId":{"type":"string","minLength":1},"joint":{"type":"string","minLength":1},"frames":{"type":"array","minItems":1,"items":{"type":"object","additionalProperties":false,"required":["at","rotationDeg"],"properties":{"at":{"type":"integer","minimum":0},"rotationDeg":{"type":"number","minimum":-180,"maximum":180},"ease":{"enum":["linear","ease-in","ease-out","ease-in-out"]}}}}}}
```

Permission matrix: viewer may search/inspect/preview; editor may create drafts and estimate; asset approver may register/approve; producer may request final render after approval; publisher may publish with separate approval. Semi-autonomous AI acts as editor on drafts only. Master Director dispatches Product/Animation roles with the same underlying model if useful, but distinct prompts and tool permissions. Every edit is reversible via revision history.

## 2.5D tool contract additions

All position fields are finite `{x,y,z}` in scene units. `add_background_layer` requires an approved static image asset version, Z and parallax factor. `set_layer_depth` changes only Z/sort bias of a draft. `set_character_view` requires an approved compatible view-set asset; the AI cannot synthesize an unregistered perspective angle at render time. `set_camera` selects `orthographic|perspective`, keyed position/target/zoom (plus bounded FOV for perspective), near/far, and cinematic moves. `set_lighting` sets bounded ambient/point/directional light keyframes; `set_shadow` selects approved shadow presets; `set_depth_of_field` sets an explicit focal distance/aperture and quality profile. `set_joint_keyframes` and `set_ik_target` remain rig-validated, including view/mesh compatibility. `attach_prop` requires a named rig anchor and X/Y/Z offset. `add_effect` requires a seeded, approved effect asset and bounded particle budget. All mutations create a new scene revision and retain undo history.

Example schema for `set_camera.request` (other tools use equivalent closed schemas and semantic checks):

```json
{"type":"object","additionalProperties":false,"required":["sceneId","projection","keyframes"],"properties":{"sceneId":{"type":"string","minLength":1},"projection":{"enum":["orthographic","perspective"]},"near":{"type":"number","exclusiveMinimum":0},"far":{"type":"number","exclusiveMinimum":0},"fovDeg":{"type":"number","minimum":10,"maximum":100},"keyframes":{"type":"array","minItems":1,"items":{"type":"object","additionalProperties":false,"required":["at","position","target"],"properties":{"at":{"type":"integer","minimum":0},"position":{"$ref":"#/$defs/vec3"},"target":{"$ref":"#/$defs/vec3"},"zoom":{"type":"number","exclusiveMinimum":0}}}}},"$defs":{"vec3":{"type":"object","additionalProperties":false,"required":["x","y","z"],"properties":{"x":{"type":"number"},"y":{"type":"number"},"z":{"type":"number"}}}}}
```

Semantic validation additionally checks `far>near`, frame bounds, camera-safe crop, view availability, lighting/shadow limits, project budget and role approval. AI Director can propose camera/light/character/joint/prop/effect changes through these functions only. It cannot execute arbitrary code, change renderer shaders/source, supply external URLs or bypass final-render/publish approvals.
