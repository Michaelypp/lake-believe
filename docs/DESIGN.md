# Design notes

## One rule

Everything you look away from turns into something else.

The whole game is a set of consequences of that sentence.

It is a rule people understand by watching for three seconds, and one that only works on a screen with an edge.

There are two games in it. On foot, a photograph is something you compose. In the seven days, it is a hand you play.

# On foot

## Why walking

Turning your head decides what is there. Walking decides what it looks like. As long as you stand still, a photograph is a selection. Once you can move, it has a near and a far: things cover each other, shrink, and line up. That is also where the jokes are. An elephant in a boat is only funny if you know how far away the elephant is.

It makes the rule bigger, too. “Can’t see” no longer means “behind me”. It means behind a column, inside the fog, or on the other side of a house.

## One photograph of memory

What is on your last photograph doesn’t change. That is the whole inventory: one slot, and it holds everything in the picture, wanted or not. So framing matters. To keep two red things and get rid of the lamp between them, you have to find a place from which the lamp isn’t in the picture. And to let go, you photograph something else.

The zoom follows from the same sentence. A longer lens sees less, and what it doesn’t see changes, so zooming in is a way of looking away from everything but one thing.

## Grandma’s album

Fourteen pages hold forty prints. A photograph answers a request, then the words she says about it go on the back. The eighth page chooses the subject of the letter. On Moving day a second choice narrows the things brought out of the flood to what will fit in one box.

On the shore, staying to hear the song takes precedence over everything in the box. Otherwise the three childhood objects unlock a memory. Without them, the ending depends on whether Grandma is still in the photograph of the door. A new trip can replace the prints while keeping the endings found so far.

On the last page she takes the camera. A second camera looks back from her position for the print. The player keeps control of their view throughout the countdown.

## Twelve places, one idea each

Every place takes one more consequence of the rule and asks for three photographs that need it.

| Place | What it is about |
| --- | --- |
| The shore | Unseen things change |
| It remembers | The last photograph holds on |
| Perspective | Near is big, far is small |
| Rabbits | Something that doesn’t change, only multiplies |
| Catch the sun | One thing so far away that only you can move |
| Columns | Hidden counts as unseen |
| Fog | So does too far away |
| Whales | Photographed together, they jump together |
| Night | Ghosts vanish when you look straight at them |
| Upside down | The reflection is the picture |
| Somebody else | What another camera looks at doesn’t change either |
| The middle of the lake | The letters of the title are things as well |

## What a photograph shows

Requests are checked with geometry. Every thing has an outline in the picture, a share of it that is inside the frame and not hidden, a mirror image, and sometimes a seat or an opening. “An elephant in the boat” means that its feet fall inside the boat’s seat on the picture, that it is further away than the boat, and that it is small enough to fit. The same numbers draw the yellow marks when a photograph would count and the dotted line between two things that nearly meet.

## Luck, but not too much

- No place can be won by opening your eyes: if the first view already answers a request, it is dealt again.
- The lake is a little kind. What is still wanted turns up more often the longer it hasn’t.
- Whoever has been stuck for half a minute gets a hint, the pause sheet has all of them, and after a minute and a half a place can be skipped.

A test player walks through every place at human speed and only uses what it has seen. It doesn’t get bored or lost, so people need several times as long.

| 30 runs each | Wide screen | Photographs | Phone |
| --- | --- | --- | --- |
| The shore | 4 s (3 to 8) | 4 | 6 s |
| It remembers | 16 s (6 to 35) | 7 | 26 s |
| Perspective | 13 s (7 to 20) | 6 | 15 s |
| Rabbits | 19 s (13 to 29) | 5 | 19 s |
| Catch the sun | 7 s (7 to 7) | 3 | 7 s |
| Columns | 47 s (6 to 85) | 8 | 67 s |
| Fog | 21 s (10 to 52) | 6 | 20 s |
| Whales | 15 s (5 to 37) | 4 | 31 s |
| Night | 12 s (5 to 58) | 6 | 19 s |
| Upside down | 8 s (2 to 15) | 6 | 13 s |
| Somebody else | 13 s (8 to 87) | 3 | 14 s |
| The middle | 66 s (2 to 119) | 8 | 77 s |

That is the middle run, with the quickest and the slowest in brackets. All 720 were finished.

A second one doesn’t plan at all. It turns at random, walks towards what it recognises, follows the dotted line and presses when the marks turn yellow. It takes minutes where the first one takes seconds, and it showed which requests were too much: three red things became two, the three colours no longer have to stand side by side, and whales turn up more often.

## The same picture

A photograph is a place, a camera and a list of what stood where, so it can be sent as a short link and taken again by somebody else. Two photographs are compared by where things are in the picture and how big. Scenery counts as well, because it is what tells you where the camera stood.

| Distance from the right spot | 0.1 m | 0.25 m | 0.5 m | 1 m | 2 m |
| --- | --- | --- | --- | --- | --- |
| Alike, at best | 96 % | 93 % | 87 % | 75 % | 60 % |

From 80 % on it counts. The number is on screen while you move, so the last few steps are a game of hot and cold.

The photo of the day needs no server and no editor. The number of the day gives a piece of lake that nobody has seen, the game takes a few thousand pictures of it, throws out the ones where things are cut off or hidden, and keeps the best. Something that seems to stand on something else is worth extra.

# The seven days

The view is a hand of cards. Turning your head is drawing new ones. Keeping something means not taking your eyes off it. Pressing the shutter is playing the hand.

| | |
| --- | --- |
| ![A photograph being scored](media/shot-score.jpg) | ![The darkroom shop](media/shot-darkroom.jpg) |

## Why it is a decision and not a lottery

If turning replaced everything, the best play would be to spin until something good turns up. It doesn’t:

- Things leave the view one at a time, from the side you turn away from. A small turn to the right gives up the leftmost thing and buys one new thing on the right.
- So the order of things matters. A pair at opposite edges can’t both be kept while you turn. A pair standing together can.
- A thing half out of the frame doesn’t count for the picture, but isn’t forgotten either. Good players park things there.
- Time is the price. Leftover daylight is money, so a slightly worse picture now can be better than a good one later.

## Scoring

`points × (1 + links + bonuses) × multipliers`

Two things are linked when they share a colour or a kind. With n matching things there are n(n−1)/2 links, so the fifth red thing is worth four times as much as the second. That curve is what makes people hold on for one more turn.

Red, yellow, blue and white all exist as emoji squares, so a daily result can be pasted anywhere, and they stay apart for most kinds of colour blindness.

## What looking does

Each special thing takes one real meaning of “looking” and turns it into a rule.

| Looking is… | Thing |
| --- | --- |
| keeping | fridge, sticky note, elephant |
| wearing out | snowman |
| warming up | candle, egg |
| rude | ghost |
| returned | cat, eyes, somebody else |
| mistaken | goldfish, mirror, chameleon |
| well timed | whale, traffic light |

## The somebody else

Now and then a person in a yellow coat stands on the lake with a camera pointed at you. Nothing explains it. If both shutters go at the same moment the picture counts double. On the title screen the same person has their back to you, until you look away.

## Outside the window

If a rule is about not looking, it should also hold when the player looks at another tab. Coming back finds a different lake, and costs three seconds of sun so that it can’t be used as a free redraw. While you are away the tab changes its name and its icon.

## Difficulty

The daily target rises faster than a starting lake can follow, so days three to five ask whether you have begun to build something. Three simulated players look, hesitate, turn and shoot at human speed. They run on exactly the same rules as the game.

| 200 weeks each | Beginner | Average | Expert |
| --- | --- | --- | --- |
| Turning speed | 95°/s | 125°/s | 160°/s |
| Thinks for | 0.62 s | 0.42 s | 0.27 s |
| Reaches Friday | 63 % | 86 % | 97 % |
| Reaches Sunday | 27 % | 56 % | 75 % |
| Finishes the week | 18 % | 44 % | 60 % |

Every lens is measured the same way: the same day played with it and without it, 250 times each. One lens that could never pay off was removed and several were changed. Bad weather lowers the target by the amount the bots lose to it, rounded in the player’s favour.

These are bots. They say that the numbers hold together, not that the game is fun. That needs people.

On Sunday there are two possible endings. One is an eclipse. On the other the rule itself gives way: things change even while you look at them, except for the ones that never forget. An elephant or a fridge bought on Monday can decide it.

## Sound

Each kind of thing is one of five steps of a scale and each colour an octave. Whatever comes into view plays its note, from its side of the picture, so a turn of the head sounds like turning a music box and two things that will link already sound related. There is no melody anywhere in the code.

## Looks

A child’s toy box under a painter’s sky. Matte, rounded, saturated toys; soft lavender and gold everywhere else, so that the four colours you score with are the only strong colours on screen. The camera body around the picture carries the numbers, which leaves the picture itself clean enough to keep.
