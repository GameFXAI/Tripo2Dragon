# Tripo2Dragon

[![A weathered dragon banks across a sea of sunlit clouds. Watch the 72 second film.](docs/cover.jpg)](https://raw.githubusercontent.com/GameFXAI/Tripo2Dragon/main/docs/showcase.mp4)

**[Watch the 72-second film](https://raw.githubusercontent.com/GameFXAI/Tripo2Dragon/main/docs/showcase.mp4)** · [Create in Tripo](https://www.tripo3d.ai/) · [Follow the workshop](docs/workshop.md) · [Codex skill](skills/tripo2dragon/SKILL.md)

Give the jaw an entire image. Give one wing the same treatment. Let the body fill the third. In the film, that decision gave the teeth and wing fingers room to survive reconstruction.

Tripo generates three textured meshes. Tripo2Dragon mirrors the wing, joins the sockets, blends the skin, builds a 28-bone flight rig and puts a rider on its back. Fly through volumetric clouds, save a dive, then shoot it again from the side.

## Start here

The included elder wyvern preset fits a long body, two hind legs and two wings. It requires aligned, textured Tripo exports. Different anatomy and orientations need adjustment. The movie documents a real build. The repo excludes raw models, input files and personal flights. Live generation uploads each chosen PNG to Tripo. The showcase displays the three input sheets, so review their contents before sharing a new cut.

Use Node 22+, Python 3.11, Chrome with WebGL 2 and FFmpeg on PATH for video. Run these commands from the repository root in an activated Python virtual environment.

```sh
npm ci
python -m pip install -r requirements.txt
```

Create an `input` folder. Put your three clean reference images there as `body.png`, `head.png` and `wing.png`. The [workshop](docs/workshop.md) includes example prompts and pose requirements.

```sh
npm run generate -- body --dry-run
npm run generate -- body
npm run generate -- head
npm run generate -- wing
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

Use the matching rig. Outputs are silent 1600 × 900 MP4s at 24 fps in `out/`. Each angle overwrites its previous render. Archive your favorites.

## Rebuild the showcase

With the three input PNGs, fitted parts and finished rig present, run the following. The last step writes `docs/showcase.mp4` with a synthesized score. The film uses a scripted flight recorded through the same take system. Its two camera passes share the same six seconds of motion.

```sh
npm run film -- --proof
npm run film -- --showcase
python scripts/score.py
```

The film typography was composed on Windows using Georgia, Segoe UI and Consolas. Check the proof frames on other systems. The [cloud renderer license](web/LICENSE) is included. This is an independent project. Tripo provides the generation service.


## Codex

To install the [Tripo2Dragon skill](skills/tripo2dragon/SKILL.md), copy the folder `skills/tripo2dragon` into `~/.codex/skills/` and open this repository in Codex. Try this task.

> Use $tripo2dragon to check my three exports, inspect the shoulder fit, then build a flyable rig. Keep my files local and show me the same bank from two angles.
