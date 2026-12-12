# AI Director tool specification proposal

All tools use one envelope: input `{projectId, revisionId, idempotencyKey, request, actor}`; output `{ok, result?, error?, costTHB, durationMs, auditId, newRevisionId?}`. Validate JSON Schema and role/tool permission before execution. Log redacted inputs/outputs and hashes, timeout, bounded retries (only transient failures), provider usage and cost. Default retry: 0 for mutations unless idempotency is proven, up to 2 for read/provider transient calls with backoff. No code execution, filesystem paths or production source editing through tools.

| Tool group | Functions | Input → output and permission |
| --- | --- | --- |
| Episode/story | `create_episode`, `generate_storyboard` | project/script → versioned episode/storyboard; editor role, generation budget |
| Assets | `search_assets`, `inspect_asset`, `generate_asset`, `validate_asset`, `register_asset` | filter/asset request → approved match or pending asset version; generation requires budget, registration requires approval role |
| Scene | `create_scene`, `set_background`, `add_character`, `set_character_position`, `set_expression`, `attach_prop`, `detach_prop`, `set_camera`, `add_effect` | scene revision + structured edit → new draft revision; no mutation of published snapshots |
| Motion | `play_animation`, `create_animation`, `set_joint_keyframes`, `set_ik_target` | rig-compatible motion request → validated timeline revision |
| Audio | `generate_voice`, `generate_lip_sync`, `generate_subtitle` | text/voice profile/timing → versioned media and cue tracks; consent/license/budget checks |
| Review/render | `preview_scene`, `inspect_scene`, `revise_scene`, `estimate_cost`, `render_video` | frozen revision → preview/QC/cost or render job; final render approval required |

Example JSON Schema fragment for `set_joint_keyframes.request`:

```json
{"type":"object","additionalProperties":false,"required":["sceneId","characterInstanceId","joint","frames"],"properties":{"sceneId":{"type":"string","minLength":1},"characterInstanceId":{"type":"string","minLength":1},"joint":{"type":"string","minLength":1},"frames":{"type":"array","minItems":1,"items":{"type":"object","additionalProperties":false,"required":["at","rotationDeg"],"properties":{"at":{"type":"integer","minimum":0},"rotationDeg":{"type":"number","minimum":-180,"maximum":180},"ease":{"enum":["linear","ease-in","ease-out","ease-in-out"]}}}}}}
```

Permission matrix: viewer may search/inspect/preview; editor may create drafts and estimate; asset approver may register/approve; producer may request final render after approval; publisher may publish with separate approval. Semi-autonomous AI acts as editor on drafts only. Master Director dispatches Product/Animation roles with the same underlying model if useful, but distinct prompts and tool permissions. Every edit is reversible via revision history.
