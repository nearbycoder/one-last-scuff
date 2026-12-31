# Cast, art, sound and licenses

An original game published by [nearbycoder](https://github.com/nearbycoder) in 2026. The project was developed with OpenAI Codex, ImageGen and Sound. June is a fictional character. Marlow High and its Spring Formal are fictional too.

## Reuse

The original code for the game, website, tests and film pipeline is available under the [MIT License](LICENSE).

To the extent the publisher holds the rights, the original game writing, visual art, music, voice performances, effects, screenshots, film and captions in this release are offered under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). Credit the project, link to the license and indicate changes. A suggested credit follows.

> One Last Scuff by nearbycoder (2026), [project](https://github.com/nearbycoder/one-last-scuff), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Art and audio made with OpenAI ImageGen and Sound.

These permissions apply to the project's contributions. No exclusive rights are asserted over model outputs. The fonts, Blood runtime and development tools have separate licenses below.

## Artwork

- The [illustration masters](art/) were produced for this project with OpenAI’s built-in ImageGen. The [art book](art/DIRECTION.md) records the individual prompts and use of each output. The [shipping images](site/assets/art/) are WebP encodings of those masters.
- The court, individual planks, lighting, mirror-ball tiles, partner animation, shoe articulation, interface, keepsake, school insignia and photo booth include additional original drawing and procedural work. The OpenGame GUI reference screens listed in the art book were consulted for interface research only.
- [Gameplay images](site/media/) and [the trailer](trailer/) were captured from the complete browser game. The promotional plates use the same original illustrations.

## Sound

OpenAI Sound generated the two instrumental scores, the equipment and shoe sounds and June’s voice, including the five trailer-only lines. A fictional speaking voice was selected by audition, then continued across batches of original dialogue. No real person was requested as a vocal model. No third-party songs, recordings or sound libraries are used.

| Recording                                              | Role                                                                                                                                |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| [A Coat of Wax](site/assets/sound/wax.mp3)             | Instrumental soul groove. The game gradually opens a low-pass filter as the court shines.                                           |
| [Front Door, Please](site/assets/sound/front-door.mp3) | Original disco score for the trailer, the dance and the website’s record player.                                                    |
| [Gym effects](site/assets/sound/gym/)                  | Thirteen prepared cues, including a crossfaded motor loop, heel drags, impacts, door and bell.                                      |
| [June](site/assets/sound/june/)                        | Thirty-one edited lines with [transcripts and durations](site/play/lines.js). The game schedules each line in response to the run.  |
| [Film narration](trailer/voice/)                       | Five edited lossless performances used alongside June’s in-game lines. The [mix](scripts/mix.mjs) also writes the English captions. |

The release contains the selected, edited performances and the materials required to build the final mix. Auditions, unused takes, private generation state and credentials are excluded.

## Third-party notices

The site serves these fonts locally. The original Latin WOFF2 files and notices come from the versions of Fontsource pinned in the npm lockfile.

| Font             | Credit                                                                                  | License                                           |
| ---------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------- |
| DM Sans          | Copyright 2014 The DM Sans Project Authors                                              | [SIL OFL 1.1](site/licenses/dm-sans.txt)          |
| Barlow Condensed | Copyright 2017 The Barlow Project Authors                                               | [SIL OFL 1.1](site/licenses/barlow-condensed.txt) |
| Graduate         | Copyright 2012 The Graduate Project Authors. Reserved Font Name “Graduate”              | [SIL OFL 1.1](site/licenses/graduate.txt)         |
| Permanent Marker | Copyright (c) 2010 by Font Diner, Inc. All rights reserved.                             | [Apache 2.0](site/licenses/permanent-marker.txt)  |
| Ultra            | Copyright (c) 2010 by Brian J. Bonislawsky DBA Astigmatic (AOETI). All rights reserved. | [Apache 2.0](site/licenses/ultra.txt)             |

The WebAssembly binary is compiled with [Blood](https://blood-lang.org/) 0.0.28. See its [MIT notice](site/licenses/blood.txt), copyright (c) 2026 Anomaly.

Build and test tools including Node.js, Playwright, axe-core, Prettier, sharp, libwebp, LLVM and FFmpeg remain external development dependencies. The public site requires no third-party JavaScript, runtime service or hosted font. It counts visitors, page views and play clicks anonymously.
