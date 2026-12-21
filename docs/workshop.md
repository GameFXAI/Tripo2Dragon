# Workshop · one body, one head, one wing

For the automatic build, run `npm run studio` and open the printed link. Choose **New images** for the three sheets below or **Project files** for saved models. **Build Dragon** runs the assembly and rigging steps in this walkthrough.

## 00:09 · Make the reference sheets

Gather material you can use. Select a broadside with an unobstructed spine, a close profile of the open jaw, and a view perpendicular to the spread membrane. In our study, a distant flight silhouette set the proportions, a grounded view explained the chest folds, and the head study set the eye and tooth spacing. Use a single neutral background. Exclude riders, shadows cast on the ground, labels, perspective grids and scenery.

To pull stills from your own video, step through a turn looking for a frame with little motion blur. For example, this extracts one frame at 12.4 seconds.

```sh
ffmpeg -ss 12.4 -i source.mp4 -frames:v 1 still.png
```

At 0:26 in the launch film, the first grid shows six source views. The camera pulls back from the first body design before showing all five images created with ChatGPT. The first two body studies helped us compare the length of the neck and the depth of the chest. We sent the third body, the separate head and one wing to Tripo for the final model.

Start with these briefs and change the anatomy and palette together.

| Sheet | Brief |
| --- | --- |
| Body | Broadside of a heavy olive wyvern without wings, long unobstructed tail, two hind feet swept back, continuous spine, thick breast, relaxed neck. Nose left. Full length visible. |
| Head | Same hide and lighting. Open jaw in profile, upper and lower teeth separated, amber eye, folds beneath the throat, a full collar at the rear for attachment. |
| Wing | One right wing, perpendicular view, thick root on the left, long leading arm, separated fingers and a taut weathered membrane. Leave room around every tip. |

## 00:45 · Generate and select

Use Tripo Image to Model for each sheet. The original runs used HD, detailed geometry and textures, PBR, then GLB export with 4096 textures. The face limits were 550,000 for the body, 400,000 for the head and 190,000 for the wing. These are ceilings. They do not predict the final mesh count or price.

The CLI requests the same model preset. Set the environment variable `TRIPO_MODEL` if your account requires another compatible version. The CLI uses Tripo MCP with browser sign-in. It stores task IDs in ignored `out/` files. If a session expires, repeat the same command with the original PNG and settings to resume. Never publish task files, grants or signed download URLs. Use `--submit` only for an explicitly authorized unattended run. It skips the credit prompt.

Review each result from both sides. Archive a candidate before replacing its GLB. We compared three bodies. The third had the broadest usable chest but its spine curved sideways. The optional `--bent` build flag applies that particular measured curve. For a different curved body, change the spline landmarks in `scripts/refine.py` first. Use the same flag for preview and final builds.

## 01:30 · Fit the sockets

The preset expects one textured triangle mesh per part with UVs, base color and normal PNGs at matching resolutions. The unpacker supports ordinary GLB and EXT_meshopt_compression. Convert other compression and texture formats before building.

Check local mesh coordinates in a DCC tool before fitting. Bake transforms. In glTF coordinates Y is up. Body and head face +Z, with the tail and neck collar at −Z. Normalize each part separately to about one unit on its longest axis. Center that axis at zero and set the lowest Y near zero. The wing lies in the YZ plane, root near Z +0.49, tip near −0.49, leading edge toward +Y. The head should reach about Y 0.77 and the torso about Y 0.18 in the study preset.

The build first writes an exploded-capable assembly in `out/parts.glb`. Drag in the preview to orbit. Press 1 for top or 2 for profile. Check the back of the jaw and both underarms. Empty space between parts means the Boolean union cannot bridge the socket. For a small gap, move the head back along Z or the right wing inward along X.

```json
{
  "head": {"scale": [1, 1, 1], "offset": [0, 0, -0.01]},
  "wing": {"scale": [1, 1, 1], "offset": [-0.008, 0, 0]}
}
```

Offsets are in normalized body coordinates, applied before mirroring. Keep `fit.json` at the project root. Repeat preview after changes. If the collar cuts through the mouth, adjust the cut plane and jaw hinge in `scripts/assemble.py`. That script also adds membrane wear. Remove the perforation list for intact wings.

## 01:39 · Make the seam disappear

A joined mesh can still read as three objects. Check these layers in order.

1. **Shape.** Inspect the silhouette in flat light. `join.py` closes open boundary loops for union, mirrors the right wing, then removes temporary caps. Nonmanifold inputs may require mesh repair before this step.
2. **Surface.** `material.mjs` blends color near the seam and fades incompatible tangent normals. `rig.mjs` shapes the upper shoulder and averages normals across material boundaries using triangle area. `web/skin.mjs` samples the same scale pattern on both sides in bind space.
3. **Motion.** Check the raised, loaded and tucked positions. Keep the leading edge attached to the ribs. Watch for light leaks, crossing tips and a bright vertical line beside the saddle. A small folding crease can remain at the trailing edge.

## 01:57 · Give the animal weight

The preset spans 150 metres and measures 90 metres nose to tail. Adjust the export scale in `scripts/size.mjs` for another design. The saddle and joint landmarks assume these proportions. Move them together if the body shape changes.

The shoulder initiates the stroke. The elbow, wrist and fingers inherit progressively delayed motion. The chest heaves with the power stroke and the tail follows the bank. We discarded a faster direct pose transfer because it made the torso look detached. The public controller uses its own procedural curve. Tune the beat in `web/creature.mjs` and compare against a fixed rear camera.

## 02:06 · Direct the flight

Run a level glide, hold W, bank fully both ways, hold Shift, release and pull up. Press Esc. Choose Replay, then Export. Use the profile render to check the neck silhouette and the wide render to inspect the tips. Keep the corresponding rig alongside the take. The format checks bone order and frame width, not the identity of the mesh.

The showcase embeds the three PNG sheets. Check them before sharing a film. The viewer stores local takes until deleted or browser storage is cleared. At 60 Hz allow roughly 3.3 MB per minute. A crash may lose the last two seconds. The folder writer accepts files up to 256 MiB. Keep an export of important takes. New footage from personal flights never enters the showcase automatically.

## Film inputs

The Vhagar case study uses supplied screen references from *House of the Dragon*, an illustrated head profile, a WIP concept marked 09A and an underside silhouette. The illustration and concept differ from the screen design. Treat them as studies of anatomy. The film includes a synthetic narration track. Supply your own cleared images and voice for a new production.

The editor reads numbered stills from the ignored `input/studies/` directory. Put the jaw, resting neck, front flight, underside, illustrated profile and concept in `0.png` through `5.png`. Use `6.jpg` through `8.jpg` for the candidate side views and `9.jpg` for an early and revised shoulder comparison. The body, head and wing Studio panels use `10.jpg` through `12.jpg`. The corresponding generation previews use `51.jpg`, `59.jpg` and `67.jpg`. A missing panel falls back to a sheet. Replace case-specific wording, prices and timings in `web/director.mjs` before sharing your work.

For narration, record one WAV per line of [the script](narration.txt), numbered from `out/voice/0.wav` to `out/voice/19.wav`. Each shot lasts nine seconds. Keep each recording under eight seconds for a natural read. The score script creates phrase-level captions with approximate internal timing. Check them against the final mix. With no WAV files it produces a music-only version.

| Film time | What to check |
|---|---|
| 00:54–01:21 | Each Studio input and generation preview beside its original textured export |
| 01:30–01:57 | Wing symmetry, collar overlap and the crease behind the shoulders |
| 01:57–02:06 | Wireframe, joint placement and delayed wrist motion |
| 02:15–02:33 | Pilot and profile views of the same dive and recovery |
