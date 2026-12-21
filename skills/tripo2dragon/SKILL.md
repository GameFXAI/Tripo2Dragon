---
name: tripo2dragon
description: Build a flyable wyvern from separate Tripo body, head and wing exports, inspect the shoulder join, record a local flight, or render alternate camera angles from a .t2d take in the Tripo2Dragon repo. Use for this pipeline and its shape-specific presets.
---

Find the Tripo2Dragon project root by locating package.json with name tripo2dragon and scripts/build.mjs. If the skill is inside a clone, it is two levels above the folder containing SKILL.md. For a standalone installation use the current checkout or the user's explicit path. Read docs/workshop.md for axis conventions and fit parameters. Run commands at that project root.

## Build in the browser

Run `npm run studio` and open the printed local URL. Use Project files for the three saved Tripo GLBs or New images for three matching PNGs. Confirm authorization for uploads and credits before approving generation. Click Build Dragon, verify each stage, then Take Flight. The isolated result is out/builds/<id>/out/rig.glb. Preserve the matching rig for replays. Use the CLI below for custom fitting or individual generations.

## Route by artifact

- Existing take and matching out/rig.glb → skip generation and assembly. Run `npm run film -- path/to/take.t2d profile` or select recorded or wide. Preserve any previous render of that name first.
- Three existing GLBs → inspect mesh orientation, textures, armature and topology before the preview. Keep the originals unchanged.
- Images only → prepare the three isolated profiles described in the workshop. Use the user's supplied material. Preserve the unsplit references outside input/. Confirm the chosen files and generation scope before transferring data or spending credits unless already authorized. Run `npm run generate -- wing --dry-run` to see the settings. With authorization use `npm run generate -- wing --submit`, inspect the result, then generate the body and head. Pause for browser sign-in if required. Never log signed links or grants. Check out/ for resumable job state before retrying. Do not start a new paid variant merely because polling failed.
- New design → agree on the anatomy before adapting the landmark curves. The default assumes two legs, one mirrored wing pair and a long tail.

## Verify the build

1. Install npm and Python dependencies per README.md. Check for existing outputs before rebuilding. `npm run build -- --preview` writes out/parts.glb. Use `npm start` and inspect /?parts from above and in profile. Fit the collar and both shoulders with fit.json. Reserve --bent for the measured third-study silhouette.
2. Run `npm run build` with the same preset. Inspect socket vertex counts and verify finite joint transforms. Never treat a completed GLB write as proof of a natural join.
3. Exercise glide, full bank both ways, W, Shift dive and pull-up. Watch shoulder continuity, tip lag, folded membranes, camera framing and the head silhouette. Keep flight controls unchanged when fixing surface problems.
4. Esc saves the local take. Replay the same take from profile and wide cameras. Compare the same instant across changes. Check output duration and a decoded frame with FFmpeg. For the workshop film, review --proof images before --showcase and scripts/score.py. For the launch cut, set FLIGHT and run node scripts/capture-build.mjs on saved models, add --cut to both film commands, then mix with scripts/launch.py --cut. Check the first five seconds, the seam reveal and both dive views.
5. Report the build paths, tests actually run and residual artifacts. Keep personal takes, source models, account data and unreleased references local unless separately authorized for distribution.


## Capture a workshop

Use /web/record.html in Chrome to capture a single tab after sign-in. Review the saved WebM for account data, frame drops and unrelated assets. For a studio still, crop to the relevant panel and label its role. Keep the generation preview distinct from the original fitted GLB. Consult docs/workshop.md for the shot list. Use FLIGHT only for a take the user selected. Verify the 30 fps turntables, matching pose times in the two dive angles, captions and the final sound mix. Report the actual credits for this run separately from estimates.
