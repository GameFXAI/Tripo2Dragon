# Tripo2Dragon

[![From three Tripo meshes to a dragon you can fly](docs/launch.jpg)](https://raw.githubusercontent.com/GameFXAI/Tripo2Dragon/main/docs/launch.mp4)

**[Watch the flight · 4:09](https://raw.githubusercontent.com/GameFXAI/Tripo2Dragon/main/docs/launch.mp4)** · [Transcript](docs/launch.txt) · [Captions](docs/launch.vtt) · [Try Tripo Studio](https://studio.tripo3d.ai/workspace/generate)

**Turn three reference images into a rigged dragon you can fly in your browser.**

[Tripo](https://studio.tripo3d.ai/workspace/generate) generates the body, head and one wing. Tripo2Dragon assembles the dragon and animates it in flight. See the [six source views and five ChatGPT images](https://raw.githubusercontent.com/GameFXAI/Tripo2Dragon/main/docs/launch.mp4#t=26), the shoulder fix at 0:55 and the same dive from two cameras at 1:12 and 1:22. [Skip to the uninterrupted flight at 1:30](https://raw.githubusercontent.com/GameFXAI/Tripo2Dragon/main/docs/launch.mp4#t=90).

The first four seconds compare a shot from *House of the Dragon* with the browser model. We used ChatGPT to generate three body options, a head and a wing. The close-up at 0:27 shows the first body design. We used body 03 for the flight rig and tuned the fit before running the automatic build. The tutorial uses a cloned voice.

## Build your dragon

With Node 22+, Python 3.11 and Chrome with WebGL 2 installed, run this from the repository root. The first start installs dependencies locally.

```sh
npm run studio
```

Open [Build a dragon](http://127.0.0.1:8186/web/build.html) and choose where to start.

- **Project files** uses your saved Tripo exports in `input/body.glb`, `input/head.glb` and `input/wing.glb`. With all three present the build stays local and costs no credits.
- **New images** takes three [matching PNGs](docs/workshop.md) of the body, open jaw and one spread wing. After you approve the charges and sign in, the tool sends missing parts to Tripo for generation and export. It reuses cached results for unchanged images and settings.

Click **Build Dragon**. The tool mirrors the wing, fits the head and shoulders, blends the skin and builds the skeleton. Choose **Take Flight** or **Download rig**. The film shows a 98-second local build with three saved models. That time excludes preparing images, generating models and tuning the fit.

The preset fits a long-bodied wyvern with two hind legs. Other proportions or orientations can require adjustments to `fit.json`. Bring your own models or images. Source assets and personal flights stay out of this repository.

[Watch the step-by-step workshop · 3:00](https://raw.githubusercontent.com/GameFXAI/Tripo2Dragon/main/docs/showcase.mp4) · [Build guide](docs/workshop.md) · [Codex skill](skills/tripo2dragon/SKILL.md) · [Workshop transcript](docs/narration.txt)

## What one build took

| Stage | What we used |
|---|---|
| Reference | Six source views, five images generated with ChatGPT and three selected inputs |
| Original Tripo build | Three body candidates, one jaw and one right wing. We kept body 03. |
| Studio demonstration | Three additional private HD generations, 80 credits each in this session. The 240 credits cover the demonstration only. Original retry costs, export costs and cleanup hours were not logged. Check your quote before submitting. |
| Local work | Fit the neck and shoulders, correct the curved spine, inspect seams, mirror the wing and tune the wingbeat. |
| Export | This build produced a skinned GLB with 204,164 triangles and 28 joints. The browser drives the animation. There are no baked animation clips. |

## Optional controls for individual parts

For manual inspection or a custom fit, use the commands below with an activated Python virtual environment. Video rendering also requires FFmpeg on PATH.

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

The browser preset scales the pelvis, hind legs and tail during playback. These adjustments leave the saved motion and exported GLB unchanged.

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

The renderer reads `out/rig.glb`. For a Studio build, use the matching `out/builds/<id>/out/rig.glb` there after backing up any existing rig. Outputs are silent 1600 × 900 MP4s at 30 fps in `out/`. Each angle overwrites its previous render. Archive your favorites.

## Record the browser

After `npm start`, open the [local recorder](http://127.0.0.1:8186/web/record.html) in Chrome. Sign into Studio first. Choose a part, press **Record tab** and select only the Studio tab. Stop and review the clip before downloading the WebM. The recorder requests up to 1440p at 60 fps with a 24 Mbps VP9 target. Actual resolution and cadence depend on your machine and the tab. It captures no microphone or system audio. Keep account information and private assets off screen.

## Rebuild the launch film

The launch film pairs a recorded flight with a cloned voice and a local build time-lapse. For your own edit, supply the [film inputs](docs/workshop.md#film-inputs), including the early shoulder close-up at `input/studies/68.png`. Use a matching rig and set `FLIGHT` to a take between 107 and 180 seconds long. Record [the 13 lines](docs/launch.txt) in your own voice as `out/cut/lines/0.wav` through `12.wav`.

```sh
node scripts/capture-build.mjs
npm run film -- --proof --cut
npm run film -- --showcase --cut
python scripts/launch.py --cut
```

Capture runs a local build from the three saved GLBs and replaces the UI stills and timing log in `out/cut/`. Check the proof frames and adjust the camera times in `web/launch.mjs` for your flight before rendering. Use FFmpeg with libass for the on-screen captions. The mix writes `out/cut/film.mp4` and replaces `docs/launch.vtt`.

Supply the two alternate body designs as `input/studies/body-01.png` and `input/studies/body-02.png`. For the split screen, set `REFERENCE_CLIP` to a local clip you can share and `REFERENCE_START` to the start time in seconds (default 0.62). For different material, update the credit in `scripts/captions.py`. Without a clip, the flyby fills the screen.

The first 90 seconds use a separate camera edit. The opening flyby raises the head and extends three neck joints for that shot. The rest of the film plays your entire take from the original camera at normal speed. The final command also replaces `out/recorded.mp4`.

The sound mix follows speed, pitch, bank and wing motion. The published film includes private sound effects. To use your own, set `FLIGHT_AUDIO` to a folder containing 44.1 kHz WAV files named `Turbulence.wav`, `Turbulence_Low.wav`, `Rumble.wav`, `Growl.wav` and `Growl_Low.wav`. Missing wind layers use filtered noise. Missing calls stay silent.

## Rebuild the workshop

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
