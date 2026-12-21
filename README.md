# Tripo2Dragon

[![A weathered dragon banks across a sea of sunlit clouds. Watch the three-minute film.](docs/cover.jpg)](https://raw.githubusercontent.com/GameFXAI/Tripo2Dragon/main/docs/showcase.mp4)

**[Watch the three-minute film](https://raw.githubusercontent.com/GameFXAI/Tripo2Dragon/main/docs/showcase.mp4)** · [Create in Tripo](https://www.tripo3d.ai/) · [Follow the workshop](docs/workshop.md) · [Codex skill](skills/tripo2dragon/SKILL.md)

Give the jaw an entire image. Give one wing the same treatment. Let the body fill the third. In the film, that decision gave the teeth and wing fingers room to survive reconstruction.

Tripo generates three textured meshes. Tripo2Dragon mirrors the wing, joins the sockets, blends the skin, builds a 28-bone flight rig and puts a rider on its back. Fly through volumetric clouds, save a dive, then shoot it again from the side.

[Read the transcript](docs/narration.txt) · [Download timed captions](docs/showcase.vtt) · [Open Tripo Studio](https://studio.tripo3d.ai/workspace/generate)

## What one build took

| Stage | What we used |
|---|---|
| Reference | Six distinct views, then three isolated input sheets |
| Original Tripo build | Three body candidates, one jaw and one right wing. We kept body 03. |
| Studio demonstration | Three additional private HD generations, 80 credits each in this session. The 240 credits cover the demonstration only. Original retry costs, export costs and cleanup hours were not logged. Check your quote before submitting. |
| Local work | Fit the neck and shoulders, correct the curved spine, inspect seams, mirror the wing and tune the wingbeat. |
| Export | This build produced a skinned GLB with 204,164 triangles and 28 joints. The browser drives the animation. There are no baked animation clips. |

Try a single wing first. Inspect the fingertips and the underside before spending credits on more parts. To fly, bring all three fitted meshes. You can reuse the same head and body when you try a different wing.

## Start here

The included elder wyvern preset fits a long body, two hind legs and two wings. It requires aligned, textured Tripo exports. Different anatomy and orientations need adjustment. The movie documents a real build. The repo excludes raw models, input files and personal flights. Live generation uploads each chosen PNG to Tripo. The showcase displays the three input sheets, so review their contents before sharing a new cut.

Use Node 22+, Python 3.11, Chrome with WebGL 2 and FFmpeg on PATH for video. Run these commands from the repository root in an activated Python virtual environment.

```sh
npm ci
python -m pip install -r requirements.txt
```

Create an `input` folder. Put your three clean reference images there as `body.png`, `head.png` and `wing.png`. The [workshop](docs/workshop.md) includes example prompts and pose requirements.

```sh
npm run generate -- wing --dry-run
npm run generate -- wing
```

Open `input/wing.glb` in a GLB viewer. Rotate it edge-on and look underneath. Keep it if the fingers reach the tips, the membrane has thickness at the root and the underside is textured. Then generate the remaining pieces.

```sh
npm run generate -- body
npm run generate -- head
```

Each live command asks for confirmation, prints a local sign-in link in the terminal and uses your Tripo credits. You can also export the three GLBs from [Tripo](https://www.tripo3d.ai/) yourself and name them `input/body.glb`, `input/head.glb` and `input/wing.glb`.

```sh
npm run build -- --preview
npm start
```

Inspect the [socket preview](http://127.0.0.1:8186/?parts). Drag to orbit, scroll to zoom, or press 1 for the top view and 2 for the side. Adjust `fit.json` until the neck and wing roots overlap the torso. Stop the server with Ctrl+C or run the next command in a second terminal.

```sh
npm run build
```

If you stopped the preview server, run `npm start` again. Open [Flight Studio](http://127.0.0.1:8186/) with the server running. The output is `out/rig.glb`. The animation runs in the browser.

## Fly and film

| Input | Action |
| --- | --- |
| W | Power stroke |
| A / D | Bank |
| ↑ / ↓ | Climb or descend |
| Shift | Tuck and dive |
| V / T | Cycle camera or light |
| Wheel | Zoom |
| Esc | Pause and save |

Recording starts on takeoff. Press Esc to replay or export. The browser stores takes in IndexedDB and writes a local copy to `out/takes/`. Delete removes the browser copy only. A take records transforms at 60 Hz. It contains no screen recording, microphone audio or keyboard log.

```sh
npm run film -- out/takes/YOUR-FILE.t2d recorded
npm run film -- out/takes/YOUR-FILE.t2d profile
npm run film -- out/takes/YOUR-FILE.t2d wide
```

Use the matching rig. Outputs are silent 1600 × 900 MP4s at 30 fps in `out/`. Each angle overwrites its previous render. Archive your favorites.

## Record the browser

After `npm start`, open the [local recorder](http://127.0.0.1:8186/web/record.html) in Chrome. Sign into Studio first. Choose a part, press **Record tab** and select only the Studio tab. Stop and review the clip before downloading the WebM. The recorder requests up to 1440p at 60 fps with a 24 Mbps VP9 target. Actual resolution and cadence depend on your machine and the tab. It captures no microphone or system audio. Keep account information and private assets off screen.

## Rebuild the showcase

The film combines Studio stills with 30 fps renders of the original fitted meshes. In the final minute a pilot flies a bank and a dive. The chase and profile cameras replay the same six seconds at two-thirds speed. Set the environment variable `FLIGHT` to a matching local .t2d file to use your own performance. Without one the renderer uses a demo take.

Supply the three input PNGs, fitted parts and finished rig. For an editorial cut, follow the [shot list](docs/workshop.md#film-inputs) and adapt the titles for your project. The score script uses your own narration if present. It replaces the bundled film, so archive it first.

```sh
npm run film -- --proof
npm run film -- --showcase
python scripts/score.py
```

The film typography was composed on Windows using Georgia, Segoe UI and Consolas. Check the proof frames on other systems. The [cloud renderer license](web/LICENSE) is included. This is an independent project. Tripo provides the generation service.


## Codex

To install the [Tripo2Dragon skill](skills/tripo2dragon/SKILL.md), copy the folder `skills/tripo2dragon` into `~/.codex/skills/` and open this repository in Codex. Try this task.

> Use $tripo2dragon to check my three exports, inspect the shoulder fit, then build a flyable rig. Keep my files local and show me the same bank from two angles.
