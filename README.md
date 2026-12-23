# What the Lake Remembers

**Grandma is starting to forget. The lake still remembers.**

[**Play it in your browser**](https://michaelypp.github.io/lake-believe/). Desktop or phone, nothing to install. [中文说明](README.zh.md)

![Walking around a ring of columns: every time one of them passes, something else stands in the middle](docs/media/ring.webp)

You are out on a lake with a camera. Whatever you can’t see changes: behind your back, and behind a column too. The one thing the lake holds on to is your last photograph. What is on it waits for you.

## How to play

**Grandma’s album** has fourteen pages and forty photographs. She gives you a sentence for each picture. What you photograph in the fog on page eight goes on the envelope in *A reply*. On page ten she wants a picture of all four of you. You’re alone on the lake.

In [Birthday, page eleven](https://michaelypp.github.io/lake-believe/#page-11), turn your back on the cake and count the candles again. In *Moving day* there’s room for just three things in the box. On the shore you can look for the door or step closer to Grandma and press F or tap the button to sit with her. In *My turn* she takes the last picture.

What you pack and what you do on the shore lead to four endings. The album remembers each one you find. Open a print and turn it over to read what Grandma wrote. Pictures and progress stay in this browser. Earlier albums can pick up at the new pages.

After the first page, open the album from **All places**. Swipe or use the left and right arrows to browse. Tap a photo to turn it over. Skip a request on a retake and your old print stays in place. After the story, open the letter inside the back cover. What you photographed in the fog and how you left the lake shape what Grandma writes. Save the letter with the last photo in your album, or download the entire book. The dotted entries offer clues to other endings.

Choose **Show gaps** to find unfinished pages. You can return to the album after each retake. Leaving a page halfway through keeps your earlier choices intact.

### One Last Roll

Open the album after the ending to find three extra chapters. You can also try them directly below. The nine prints have their own counter and leave your ending intact.

- [Sound check](https://michaelypp.github.io/lake-believe/#roll-1) — Every evening at six, Grandma read out the ferry times on the radio. Someone else wanted the microphone.
- [The last ferry](https://michaelypp.github.io/lake-believe/#roll-2) — Night falls. The little yellow boat is waiting for a passenger under the water.
- [The school window](https://michaelypp.github.io/lake-believe/#roll-3) — Stand on either side of the same window, fifty-eight years apart.

Press H or gamepad X, or tap the question mark. Follow the arrow on foot, then turn the camera yourself. Get all nine prints to read the note on the envelope. Save the roll as a single picture or take it with you in an album backup.

### Progress and controls

**Moving to a new device?** Open Settings on the title screen and select **Export backup**. On the other device, choose **Open backup**, select the JSON file, check the page count and choose **Merge albums**. This fills gaps and keeps existing pictures and choices. A backup contains Grandma’s album only. Other modes and settings stay on the original device.

**All places** also has twelve short lists. Each one asks for three photographs. Take them, and a door opens behind you.

- **Look away to change things, take a picture to keep them.** The lake only remembers the last one, so photographing something else lets go of the rest.
- **Stand in the right place.** Far is small and near is big: from the right spot an elephant fits in a boat, a flamingo stands on a plinth and the sun lies in the palm of a hand.
- **Every place has its own trouble.** Rabbits that multiply whenever you look back, fog, whales that jump together once they have been photographed together, ghosts that can’t stand being stared at, a day when everything is upside down, and somebody else with a camera.

WASD to walk, mouse to look, left and right arrows to turn, wheel to zoom, click or Space to shoot. On a phone the left thumb walks, the right thumb looks and two fingers zoom. In story mode you can also tap the magnification beside the shutter to zoom with one thumb.

Use I / K to look up or down and Q / E to zoom out or in. For a story hint and a clear sketch, press H, tap the question mark or press X on a gamepad. Press P to pause, adjust sensitivity and inertia separately or turn on a rule of thirds grid. On a standard gamepad, move with the left stick, look with the right and zoom with the triggers. A takes a picture, Y sits down and Menu pauses.

| | |
| --- | --- |
| ![An elephant that seems to sit in a boat](docs/media/boat-en.jpg) | ![The moon on the roof of a house at night](docs/media/roof-en.jpg) |
| ![Taking the photo of the day again, 100 % alike](docs/media/same-en.jpg) | ![Somebody else on the lake](docs/media/other.jpg) |

### And when you’re through

- **Photo of the day.** One photograph a day, the same for everybody. Find where it was taken, wait for the right things to turn up, stand in the same spot, and see how alike yours is.
- **Dare a friend.** Any photograph you take can be sent as a link. It opens the same place on the lake, with your picture to copy.
- **Seven days.** The other way to play: you stand still, things that share a colour or a kind get linked, and you have until sunset to make the points. At night, leftover sunlight buys new things for the lake and lenses for the camera.
- **Just wander.** No slip, no clock, and the time of day on a slider.

The rule doesn’t stop at the edge of the window. Try looking at another tab.

## How it is made

No engine, no libraries, no downloaded art or sound. The game and its tools use plain JavaScript.

| Part | How |
| --- | --- |
| Rendering | Hand-written WebGL2: planar reflections, procedural water, soft contact shadows, fog, a lens pass. Resolution adapts to the device. |
| Photographs | A photograph is judged by geometry, not by pixels: every outline is projected into the picture, along with what hides it, its mirror image, the sun, and the place on a boat or a roof where something could seem to sit ([`src/core/walk.js`](src/core/walk.js), [`asks.js`](src/core/asks.js)) |
| Links | A photograph fits into about a hundred letters: the place, the camera and what stood where. That is enough to rebuild it anywhere and to compare two of them ([`src/core/same.js`](src/core/same.js)) |
| Photo of the day | The game takes a few thousand pictures of one unseen place and keeps the best looking one. No server. |
| Models | 57 models sculpted in Python as signed distance fields, then turned into meshes with baked shading ([`tools/sculpt`](tools/sculpt)). Each is stored as a walk over its surface; together they take 810 KB, and the title is up after the first 160. |
| Clouds | A small volumetric ray marcher in C, baked to two panoramas ([`tools/clouds`](tools/clouds)) |
| Sound | Every sound is synthesised in the browser. Each kind of thing is a step of the scale and each colour an octave, so turning your head plays the lake like a music box ([`src/audio`](src/audio)) |
| Trailer | The game films itself from a storyboard, one frame at a time, and writes its own sound ([`tools/film`](tools/film)) |

### Checked by players who aren’t there

- A solver looks for a place to stand for each of the 36 photographs, on a wide screen and on a phone. If one couldn’t be taken, the tests would fail.
- A test player walks through all twelve places at human speed, using only what it has seen. Its runs set the number of photographs that earns a star.
- For the seven days, three simulated players of different skill play hundreds of weeks: the beginner gets through 18 % of them, the average player 44 %, the expert 60 %.

The reasoning behind the design is in [docs/DESIGN.md](docs/DESIGN.md).

```sh
npm start         # serves the folder on localhost:8123
npm test          # controls, story, places, words and models
node tools/sim/pages.mjs window  # check the school window on wide, square and phone screens
node tools/sim/onfoot.mjs 11-14 --story --runs 5  # walk from Birthday through My turn
npm run places    # the test player walks through every place 20 times
npm run balance   # bots play 200 weeks of the seven days
```

## Credits and licence

A game by Michaelyp.

Code and assets are under the [MIT licence](LICENSE). The fonts, Chiron GoRound TC and LXGW WenKai, are under the SIL Open Font License ([details](assets/FONTS.md)).
