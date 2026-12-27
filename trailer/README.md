# Save me a dance

[![June and the buffer in the gym.](../site/media/poster.jpg)](https://nearbycoder.github.io/one-last-scuff/media/one-last-scuff-web.mp4)

[Watch the film](https://nearbycoder.github.io/one-last-scuff/media/one-last-scuff-web.mp4) · [1080p MP4](https://nearbycoder.github.io/one-last-scuff/media/one-last-scuff.mp4) · [English captions](../site/media/one-last-scuff.vtt) · [Film and transcript on the game site](https://nearbycoder.github.io/one-last-scuff/)

The film runs 64 seconds. It opens on a perfect floor, lets June explain the two brakes she has left, then returns to the same run for a hard lesson at the closet door.

## Rebuild

Use the repository root, the [main build instructions](../README.md), a Playwright Chromium installation or local Google Chrome, and FFmpeg with libx264, AAC, FLAC and MP3 support. The release used FFmpeg 9.1. Allow about 2 GB of scratch space for browser captures, the mix and the encode. All illustrations, recordings, font files and input sequences are in the repository.

```sh
npm ci
npx playwright install chromium
npm run stills
npm run film
npm run test:media
```

These commands replace the media in [site/media/](../site/media/). The input timing and cut list are deterministic. Browser rasterization, font antialiasing, audio codecs and the output bytes may vary across platforms. The build requires no model calls or private session data.

## How the shots were made

1. [capture.mjs](../scripts/capture.mjs) starts a new browser profile at 1920 × 1080 and mounts the same static build served to players. It uses the ordinary settings menu to hide in-game speech captions for the film's own narration. Keyboard events follow [the four recordings](../tests/runs/) through 8,817 ticks. A controlled animation clock advances at the game's fixed step. The harness counts calls to Blood and verifies each win. It never sets June's position, clears a tile or advances a level by editing state.
2. [edit.mjs](edit.mjs) maps the 1,920 output frames to source room, simulation tick and camera framing. The capture stage writes 1,475 distinct browser frames into `work/reel/`. Slow motion, brief holds and reframing let the audience follow the heel marks. Wide shots keep the HUD and controls.
3. [graphics.mjs](graphics.mjs) draws the title plates, cover, poster and social artwork with the game's own illustrations and typefaces. The damage count is an editorial overlay on the real loss.
4. [mix.mjs](../scripts/mix.mjs) places the recorded sounds, June's narration and the original disco score _Front Door, Please_ in stereo at 48 kHz. It lowers the band around the voice, limits the mix with headroom, writes `work/mix.wav` and times 19 English WebVTT cues.
5. [render.mjs](../scripts/render.mjs) sends the edited frames to FFmpeg at 30 fps. The MP4 contains H.264 in 4:2:0 Rec. 709 with stereo AAC audio and a front-loaded movie index for progressive playback.

6. [web-video.mjs](../scripts/web-video.mjs) makes the smaller 1280 × 720 site and arcade copy. A two-pass encode places keyframes on cuts and keeps gaps at or below 40 frames for scrubbing. It copies the original AAC stream without re-encoding. Both files use the same English WebVTT track. Run `npm run film:web` to make just this copy from the full-resolution MP4.

If a capture is interrupted, `node scripts/capture.mjs --reel --resume` fills missing frames. Only reuse frames from the same game and cut list. Then run `node scripts/mix.mjs` and `node scripts/render.mjs --encode`, then `npm run film:web`.

## The moment at the door

The [third room's input recording](../tests/runs/panic-2.json) has only normal drive, pivot, coast and brake actions. [The simulation tests](../tests/simulation.test.mjs) replay it against the shipped WebAssembly.

|  Tick | What happens                                                            |
| ----: | ----------------------------------------------------------------------- |
| 2,807 | All 76 panels shine.                                                    |
| 3,095 | A pad clips the jamb. June spins and the first light goes out.          |
| 3,244 | The heels have crossed the mirror ball. Only 64 panels remain polished. |
| 3,529 | All 76 lights come back on.                                             |
| 3,648 | Both pads and both shoes clear the court. The door can close.           |

## Performances

OpenAI Sound created the score, effects and original fictional voice for June. The five [film-only performances](voice/) are edited FLAC recordings. Other lines come from [the game](../site/assets/sound/june/). The narration, soundtrack and illustrations share the [project's asset terms](../ASSETS.md).
