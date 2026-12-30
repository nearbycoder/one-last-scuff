# One Last Scuff

[![Miss June rides a red floor buffer across the reflection of a high-school prom.](site/media/cover.jpg)](https://nearbycoder.github.io/one-last-scuff/play/)

**[Play in your browser](https://nearbycoder.github.io/one-last-scuff/play/)** · [Game site](https://nearbycoder.github.io/one-last-scuff/) · [Gameplay trailer](https://nearbycoder.github.io/one-last-scuff/media/one-last-scuff-web.mp4) · [1080p MP4](https://nearbycoder.github.io/one-last-scuff/media/one-last-scuff.mp4) · [English captions](site/media/one-last-scuff.vtt) · [Credits](ASSETS.md)

Marlow High, 1978. June has set up thirty-one proms and slipped out the supply closet door before the first song every time. Tonight she wore her good shoes. Just in case.

Ride an industrial floor buffer. Every panel you finish turns slick and shows a little more of the dance. Your heels can save you from a wall, but they'll also drag two black tracks through your work. Even at 100%, you can lose a dozen panels on the way to the closet.

## Three controls

| Action           | Keyboard    | Touch or mouse       | Standard controller   |
| ---------------- | ----------- | -------------------- | --------------------- |
| Pivot            | Hold A or D | Hold Left or Right   | One bumper or trigger |
| Drive and polish | A + D or ↑  | Drive, or both sides | Both bumpers or ↑     |
| Coast            | Release     | Lift                 | Release               |
| Brake and scuff  | Space or ↓  | Heels                | A / × or ↓            |
| Pause            | Esc or P    | Pause in the top bar | Start                 |
| Retry            | R           | Retry, also in pause | X / □                 |

Slide a finger or mouse across the pedals to switch between turning and driving. Over the court itself, the left and right mouse buttons power the pads and the middle button plants both heels. In menus use arrows or A and D, then Enter or Space. On a controller use the D-pad or left stick, the bottom face button to select, and the right one to go back.

- **The Key** has 40 panels. Start with a long straight pass. A spinning pad must reach the dot at a panel's center. Leave yourself a strip of dull wood for the turn.
- **The Bleachers** has 52. Skim the padding at an angle to redirect a slide. A square hit at speed will send June spinning.
- **The Last Square** has 76. Polish the red panels again to repair them. Coast onto the striped rubber mat with both pads and both shoes off the floor. You can park early and drive back out.
- **Second Shift** puts the folding chairs out. Try to finish all 71 exposed panels without a single heel mark, including those left by spins.

At the end of either full-court run, **Keep my drawing** saves a dance card with your own skid lines as a PNG.

[![The spinning pads reveal the dancers between the folded bleachers.](site/media/bleachers.jpg)](site/media/bleachers.jpg)

[First pass](site/media/first-pass.jpg) · [All clear](site/media/mirror-ball.jpg) · [Twelve panels lost](site/media/skid.jpg) · [Second Shift](site/media/second-shift.jpg)

## Saving and accessibility

The current position, skid history, settings, best times and clean-shoe awards stay in the browser. The game checkpoints every 2½ seconds of simulated play and on pause. If browser storage is blocked, you can still finish the shift in the current tab. Pause after an accidental restart to undo it. Losing focus pauses play and releases held controls.

Press M or use the speaker button to mute. Settings include separate music, effects and voice levels, captions, reduced motion and extra markers for unfinished panels. Captions stay available when audio is muted, blocked or missing. The first run follows your system's reduced-motion preference. On a tall screen the whole court rotates so the supply closet is at the top.

## Run the game locally

The complete static release, including the compiled engine, is in [site/](site/). Serve that directory over HTTP. Opening the HTML from disk will generally block ES modules or WebAssembly loading.

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory site
```

Visit [the site](http://127.0.0.1:8080/) or [the player](http://127.0.0.1:8080/play/). There is no runtime package manager, account or external font service. The website counts visitors, page views and play clicks anonymously. A static host can mount this directory under a subpath. Serve `.wasm` as `application/wasm`, `.vtt` as `text/vtt` and support byte ranges for the MP4.

For a cross-origin arcade, embed the player directly. Let the game receive focus and a user gesture for sound. A restrictive sandbox can prevent storage or the optional PNG download.

```html
<iframe
  title="One Last Scuff"
  src="https://nearbycoder.github.io/one-last-scuff/play/"
  allow="gamepad; autoplay; fullscreen"
  style="width:100%;height:100dvh;border:0"
></iframe>
```

## Build the Blood simulation

[game/scuff.blood](game/scuff.blood) owns the four layouts, grip and torque, pad spin-down, contact resolution, shoes, surface damage and repairs, story thresholds, mat checks and progression. It advances in fixed 1/60-second steps. The browser passes a three-bit input mask through [simulation.js](site/play/simulation.js). The exported `scuff_start`, `scuff_tick` and `scuff_next` functions work on the same 316-number slice. The WebAssembly module imports no host functions.

1. Install Node.js 22.14 or newer. Use `npm ci` for the pinned development tools.
2. Unpack [Blood 0.0.24](https://github.com/anomalyco/blood/releases/tag/v0.0.24) for your platform with its standard library. Point `BLOOD` at the executable. The script looks for `~/.blood/toolchains/v0.0.24/blood` and then checks the version on PATH.
3. Make Clang and `wasm-ld` available. The release build used LLVM and LLD 22 on macOS arm64. The script recognizes the Apple Silicon Homebrew paths. Elsewhere, set `BLOOD_CC` and `BLOOD_WASM_LD` to the corresponding executables.

```sh
npm ci
npm run check
npm run test:blood
npm run build
npm test
```

[scripts/blood.sh](scripts/blood.sh) isolates the compiler database in `$XDG_CACHE_HOME/one-last-scuff/blood-0.0.24`, falling back to `~/.cache` as the cache root. Set `SCUFF_DB` to use a different directory outside the checkout. The build generates [layout.js](site/play/layout.js) from [layout.blood](game/layout.blood), then compiles the `scuff` package for `wasm32-unknown-unknown` as a standalone cdylib at optimization level 3. Both outputs are checked in. A fresh release build should leave them unchanged.

## Test and reproduce

```sh
npx playwright install chromium webkit firefox
npm run qa:all
npm run test:a11y
npm run test:media
```

- `npm test` runs the WebAssembly module directly, including complete no-scuff solutions, collision stress, saved-state comparison and narration tests. The [recordings](tests/runs/) are lists of input masks and durations. No position or score is injected during replay.
- `npm run qa` exercises Chromium only. `qa:all` also runs WebKit and Firefox. Tests use isolated browser profiles, a nested static route and a separate origin for the frame and video tests. They exercise menu navigation, mouse chords, keyboard, emulated touch, a simulated standard controller, storage denial, recovery, wins and retries. A controlled animation clock allows exact input timing. The browser tests also exercise real-time controls without that clock.
- `npm run test:a11y` checks 13 interface states at three window sizes with axe-core. Automated checks cannot evaluate the whole experience of playing a visual action game.
- `npm run test:media` uses FFmpeg and ffprobe to inspect the release, audio, encodings, captions, image sizes and relative links. `npm run test:live` additionally compares deployed files to this checkout. `npm run qa:live` uses the public player and site.
- `npm run art` rebuilds the WebPs and vendored fonts using cwebp 1.6.0 and the locked Fontsource packages. See [the art book](art/DIRECTION.md) and [the trailer build](trailer/README.md) for illustration masters, capture, music, narration, editing and export.

The [offline route finder](scripts/route.mjs) can search for new solutions. For example, `node scripts/route.mjs 2 panic` rewrites the third room's failure-and-recovery recording. Keep the checked-in recordings to reproduce the film.

## Sharing

[Press materials](PRESS.md) include the trailer, stills, cover and a short voice clip. [Releases](https://github.com/nearbycoder/one-last-scuff/releases/latest) include a ready-to-host site ZIP. Serve its extracted `one-last-scuff` directory as described above. To reproduce the release archives from a committed checkout, run `npm run dist`. The files and their SHA-256 checksums go into `work/dist/`.

Code is [MIT licensed](LICENSE). Original assets are offered under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) to the extent the publisher holds the rights. [ASSETS.md](ASSETS.md) lists the original ImageGen illustrations, Sound recordings, credits, attribution and separate third-party licenses.

_For the people who stay to fold the chairs._
