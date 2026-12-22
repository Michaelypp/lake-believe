# Design notes

## One rule

Everything you look away from turns into something else.

The whole game is a set of consequences of that sentence. The view is a hand of cards. Turning your head is drawing new ones. Keeping something means not taking your eyes off it. Pressing the shutter is playing the hand.

It is a rule people understand by watching for three seconds, and one that only works on a screen with an edge.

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
