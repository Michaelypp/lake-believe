# Lake Believe

**Everything you look away from turns into something else.**

[**Play it in your browser**](https://michaelypp.github.io/lake-believe/). Desktop or phone, nothing to install. [中文说明](README.zh.md)

![You look at a red chair, look away, look back, and it is a whale](docs/media/look-away.webp)

You stand in the middle of a lake that has everything in it and can’t keep any of it. Turn your head and whatever was behind you is gone, replaced by something new. Turn back, and the chair is a whale. The only thing that stays the way it was is a photograph.

## How to play

- **Hold on, let go.** What is in view stays. What leaves the view changes. Keep the good things at one side of the picture and swing the rest out.
- **Make links.** Things that share a colour or a kind get linked. Every link raises the multiplier.
- **Shoot before sunset.** A few frames, sixty seconds, a number of points to reach. Sunlight you didn’t need is money in the darkroom, where you print new things into the lake and pick up lenses.

Seven days. Mouse or arrow keys to look, click or Space to shoot. On a phone, drag, or stand up and turn with your whole body.

| | |
| --- | --- |
| ![A photograph being scored](docs/media/shot-score.jpg) | ![The darkroom shop](docs/media/shot-darkroom.jpg) |
| ![The day gravity got it wrong](docs/media/shot-upside.jpg) | ![Somebody else is taking a picture of you](docs/media/shot-someone.jpg) |

## What’s in it

- 38 things that behave differently when watched: a cat that follows your eyes, a ghost you mustn’t look straight at, an egg that only hatches while you watch, a goldfish that forgets who it is.
- 29 lenses and bits of gear, 5 cameras, 10 kinds of strange weather, and letters from people who want one particular picture.
- **Today’s lake**: the same lake for everyone, once a day, with a result you can paste as coloured squares. Holidays get lakes of their own.
- **Send a photo**: a link rebuilds your photograph as a place your friend can stand in.
- **Make a video**: the week becomes a short upright film in which every photo plays the notes of what is in it.
- The rule doesn’t stop at the edge of the window. Try looking at another tab.

## How it is made

No engine, no libraries, no downloaded art or sound. The whole thing is about 5,000 lines of plain JavaScript and some tools.

| Part | How |
| --- | --- |
| Rendering | Hand-written WebGL2: planar reflections, procedural water, soft contact shadows, links, a lens pass. Resolution adapts to the device. |
| Models | The 38 things and the letters of the title are sculpted in Python as signed distance fields, then turned into meshes with baked shading ([`tools/sculpt`](tools/sculpt)) |
| Loading | 350 KB until the title is up, the rest while you look at it. All 48 models take 560 KB: each is stored as a walk over its surface, every new corner as its distance from where you would expect it. |
| Clouds | A small volumetric ray marcher in C, baked to two panoramas ([`tools/clouds`](tools/clouds)) |
| Sound | Every sound is synthesised in the browser. Each kind of thing is a step of the scale and each colour an octave, so turning your head plays the lake like a music box ([`src/audio`](src/audio)) |
| Rules | Pure functions with no drawing in them, shared by the game, the tests and the bots ([`src/core`](src/core)) |
| Trailer | The game films itself from a storyboard, one frame at a time, and writes its own sound ([`tools/film`](tools/film)) |
| Balance | Three simulated players of different skill play hundreds of weeks ([`tools/sim`](tools/sim)) |

Win rates over 200 simulated weeks: beginner 18 %, average 44 %, expert 60 %. The reasoning behind the design is in [docs/DESIGN.md](docs/DESIGN.md).

```sh
npm start         # serves the folder on localhost:8123
npm test          # 37 tests of the rules, the words and the models
npm run balance   # bots play 200 weeks each
```

## Credits and licence

A game by Michaelyp.

Code and assets are under the [MIT licence](LICENSE). The fonts, Chiron GoRound TC and LXGW WenKai, are under the SIL Open Font License ([details](assets/FONTS.md)).
