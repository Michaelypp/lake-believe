# Design notes

## One rule

Everything you look away from turns into something else.

The whole game is a set of consequences of that sentence.

It is a rule people understand by watching for three seconds, and one that only works on a screen with an edge.

There are three games in it. In the village, a photograph is something you take with you. On foot, it is something you compose. In the seven days, it is a hand you play.

# The village

## What playtesting said

The version before this one had good single ideas and a wrong shape. Players were bored. Nearly every request came down to getting things onto one line, the places were empty and small, some photographs took minutes because nobody could tell what was still missing, and others were solved before the sentence was read. So the village started from those five complaints rather than from a feature.

| Complaint | Answer |
| --- | --- |
| Boring | A photograph does something. What is in it comes into today, and you can walk on it, climb it or give it away. |
| Everything on one line | A sentence asks who, when and from where. The three are looked for in different ways: by asking, by turning the film, by walking. |
| Empty | Two populations. That day has fifty people with timetables; today has twenty-six who came to look, and who react. The barest places were measured and then furnished. |
| Small | One connected valley with height in it: under the stage, up a tree, along a rope, onto a hill. |
| The judging takes forever | Lights fill gradually, and a picture that is nearly right says what is wrong with it. |
| Too obvious | Grandma describes what it felt like, not what it looks like. The answer is never the noun in the sentence. |

## Where it was bare

“Empty” is hard to argue with and easy to measure. A script stood in 591 places, looked round in both times, and counted how much there was to see: edges per picture, as a stand-in for things. The street came out well. The two worst were the insides of the houses, which nobody had furnished because the doors were shut, and the lawns behind them, which were lawns.

The shut doors turned out to be the better idea. People do other things behind a door than in front of one, so the houses are full of what the street doesn’t show: three who need a fourth for mahjong, a man who sings in the bath, two people in the middle of a pillow fight. The finder can’t look through a door, but if you hold it up to one you can tell whether somebody is in, by what you hear and what you smell. To see it you have to get into the ruin and take the picture from inside.

Behind the houses is the work. Everything that has to dry was out on the grass that day: cloth, umbrellas, noodles, soy sauce in its jars, a boat that was never finished. All of it exists twice, like the rest of the village. What sixty years at the bottom of a lake leave of a noodle rack is four posts.

## Voices

Grandma had a spoken voice for an hour, made with a speech model and aged with a tremor. In an empty, drowned village an old woman's voice that isn't quite a person's is a horror game, and this isn't one.

Then everybody bleeped, and that was better, but the dog still barked. A synthesised bark is a throat that isn’t there, and with an echo on it, in an empty street, it is worse than the grandmother was. The goose honked like a gate and the elephant moaned. One sentence from a play session settled it: the dog’s voice is so frightening, it’s like being in a horror game.

So now everything that is alive says *zzt*. One short electronic buzz for every character, and the words appear along with them. Who is speaking is pitch and pace: children are high and fast, the old man looking for his door is lower and slower, the dog is two quick ones. The pitches are steps of the scale the music is in, a sentence goes down, a question ends high, and the same word always sounds the same. It is computed in `src/audio/babble.js`; there are no recordings.

The rules behind it are short, and the tests hold them. Nothing growls: next to nothing below 220 Hz, and nothing long. Nothing echoes, because an echo is what makes a place empty. No wind. The past can only be heard while the camera is up. And while you walk, a small band plays her rowing song, which steps back when somebody talks and stops for the last chapter. Settings has *beep* and *chirp* instead of *zzt*, and *off*.

## Two times in one frame

The past could have been a level you switch to. It is a window instead, held up in front of the present and exactly aligned with it, because the comparison is the point: this wall, that wall. It costs one more render of the scene inside the finder. It pays for itself in play, since you can walk with the camera up and use the past as a map of the present.

The day runs on by itself while you look, and the wheel turns it. Everybody’s place is a pure function of the hour, so turning back is as cheap as turning on, and a hint can say “a little past nine” and be right.

## Somebody in yellow

*(This gives something away.)* For most of the game the finder is a one-way window. Then there is a drawing on the blackboard: she was told to draw her family, and there is one too many, all in yellow, with a box in front of the face. She asks what you are wearing today.

From then on she looks back. Whenever the finder finds her standing still, she turns round and waves, and if you take the picture she stands in today and waves there too. For a long time it is the only thing in the past that isn’t a function of the hour, which is why it works, and it costs one more pose of one figure.

The drawing comes after the picture at the photographer’s, because by then the self-timer has shown everybody their own raincoat, and before the end, because the end is about who gets to stay.

Then it goes on, twice. A picture hung in the photographer’s window for years, and nobody could say who it was. Go and look, and there is an empty place in the glass case. The photographer can’t see a stranger without wanting a picture, so bring him here and stand in front of him. An hour later, in the past, it hangs there. It really is that picture, with whatever was behind you and with the yellow put on by hand, rebuilt out of nine thousand small tiles.

Three puzzles work like that: something you do today changes that day. The goose is the funny one. Grandma says it never cared about anybody until, one day, it began to glare at everyone in yellow. So it has to get to know you first. The pear is the sad one. *Share a pear and you’ll be parted, my brother said. We shared it.* The pear woman lets everybody taste one, and a girl of eight is only one photograph away. She says she’ll save half for her brother. Then there is a tree in the yard that wasn’t there this morning and is sixty years old, in flower, in December. The last chapter is played under it.

And the postman has been carrying a letter around that he couldn’t deliver, because the envelope says *To the One in Yellow*. It ends with *We eat when it gets dark. I’ll keep a bowl for you.* There are five bowls on the table in the last chapter. There always were.

## Two hours at once

One photograph, one moment: for a long time that was the whole grammar, and playtesters called some of what it can say too obvious. The second half of the game needed a verb of its own.

It is an old fault. Cameras like hers don’t stop you from forgetting to wind the film on, and then two pictures end up on the same piece of it. Press X, and what is in the finder stays there, half transparent, while you turn to another hour or walk to another place. The next picture goes on top, and everybody from both of them comes along.

The words for it never worked. “Two hours on one piece of film” is clear once you know it. So the first time Grandma speaks of it, the game shows a sum instead: one goose, at ten past eleven, plus one goose, at ten past twelve, is one picture with two geese.

It opens up the one thing a photograph can’t do, which is to bring people together who weren’t. She waited at the well until twenty past eight, and he came running at ten to nine. The photographer kept a gap for himself in the middle of the big group photograph, pressed, ran, and didn’t make it. The girl who is asleep in a water jar at half past six in the morning can be told something by the girl who is having supper that evening: *Get up, quick. Today is going to be so good.* The first lesson is a joke, though. Her brother used to boast that he could surround her all by himself.

It can’t be got wrong. The second press always ends in a photograph, so at worst it is a strange one, and two of the same goose is its own reward.

## She hides, you look

All the other sentences wait until you get there. This one runs away. While her note about it is in front of you, the girl isn’t where that evening usually has her but in one of five places, and each has a line to go with it: *The third time, I was higher up than anybody. The fourth time, my hiding place could walk.* You find her by looking, not by pressing. She jumps, laughs, and is off to the next one, and if you have no idea you can listen for the giggling.

The last line is *The last time, I didn’t hide.* She is standing exactly opposite to where you were looking when you raised the camera, so putting it down and turning round doesn’t help: she will be behind you again. You have to turn round with the camera up.

## Where was this taken?

The sentences are good for one time through. After that the village was a beautiful place with nothing to do in it, and there was no reason to show it to anybody.

This is the opposite of a sentence. There are no words in it, just an old photograph: you know exactly what it has to look like, and not where, or when. So you read it the way people read old photographs. Which way do the shadows fall, whose roof is that, was the cart there in the morning? Everything the village already had turns into evidence, down to the timetables of fifty people.

**Points.** Fifty for the place, thirty for the hour, twenty for the direction, and each of them falls off gently: ten metres off is still worth something, and the first step is free. The direction counts for less the further away you are, because pointing the right way in the wrong street isn’t clever. Ninety is “this is the place”, and at a glance nobody could tell the two pictures apart any more. When they are shown one after the other in the same frame, whatever is different jumps.

**Asking.** Nobody should be stuck in front of a wall. The people of today will look at the photograph, and everybody recognises something else in it: the corner, the direction, the time of day, or a face. It costs nothing. It is only written down, *asked two people*, next to the time it took, and the players who care about that care a great deal.

**One a day,** easy on Mondays, hard on Sundays, the same for everybody and with no server: the list is in the game. It was made by a machine that walked over the whole village at every hour and kept views with something in them, and then by eye. 314 stayed.

**Five on a roll** is for those who don’t want to stop. Five photographs and eight pieces of film, so three can be spent twice. After every picture there is a decision: is 70 good enough, or is this the one to try again? Each is a walk of about twenty to seventy metres from the last, so it is also a stroll through the village with somewhere to be. Four letters decide which five, and whoever has the same letters gets the same five.

**What gets sent** is a picture and not a link, because pictures are what people send. It has the photographs, the points in red pencil and a square to scan, which is the link after all. It also has the way you walked, as a line without the map. That gives nothing away, and it says everything about how it went.

## Nobody leaves

A photograph holds one moment, and the next one lets it go. Everything in the village is built on that. So here is the same village with the rule broken: whoever is in the picture stays.

**A number while you aim.** The finder counts, +7, +12, +16, and a dot stands over everybody who would come. Those who are too far away or half behind a wall get a small one. Nobody has to be told what a good picture is. Turn the film, take three steps to the left, and the number goes up.

**Ten pictures.** Without a limit it is a toy, and after five minutes nobody knows why they are doing it. With ten, the first look is already a trap: there are sixteen people on Old Street right where you start, and twenty-six in front of the stage for whoever knows to be there at twenty-five past five. Whoever has come back is missing from that day, so no crowd can be used twice, and from the third picture on it is about those who never went out: a man in his tub, three women at a mahjong table. There are fifty-nine heads. A search through 330,000 possible pictures got forty-eight of them with ten.

**Her map** has a film under it. Pull it, and all the dots walk through their day. The place and the hour are decided there; the picture still has to be taken.

**They get on with it.** Everybody keeps the clock they had when the picture was taken, and it goes on at about half the speed. So the rows from the group picture break up after a few seconds and walk home across the water, the lamplighter goes to his lamps, and somebody standing on the elephant is taken along. Nothing was animated for this. They have had their timetables since the first day, and until now you could only look at them.

**Grey until then.** The colour comes back where somebody has come back, and the sky goes from violet to the blue of that day. When the film is used up they line up on the square: whoever sits goes to the front, whoever is holding a barbell over his head goes to the back. You run into the middle, three, two, one. The sky behind you says how well it went before you have read the number.

**Then it gets dark.** In my first version the number came right after the flash, and there was no moment left to look at the rows. Now the sun goes down in eight seconds and everybody who came back lets a lantern go. Few people, few lights. A second picture is taken then, and that one is on the card you send.

## A few seconds

What came along used to stand in today like a cut-out, and it was the first thing playtesters called boring: a lot of things in a row, and none of them new. Now a fresh photograph has a few seconds left in it. Whoever comes along looks round, says something, and does what they always did: the goose picks a fight, the clown juggles, the lamplighter lights the stumps of his lamps, and they stay lit.

Three rules keep it from getting in the way. The riddles and the walls only know where the photograph says a thing is, so everybody walks back there in the end. One of them talks at a time, and Grandma after them. And when a photograph is the answer to one of her sentences, nobody else says a word.

Whoever has been given away stays awake for good. That was the answer to *a bit empty*: the street fills up with people who have something to do.

## The other photographers

You photograph the past. The people of today photograph you. Whatever turns up here for the first time is posted in the town’s group chat, in a picture taken from where a bystander could be standing: a hundred places are tried, and the one with a clear view of both of you wins. If there is none, it was the reservoir’s camera.

It is the joke of the game, and it does two jobs besides. Every thing is posted once, so the chat is a list of what you haven’t tried yet. And it asks a question that the rest of the story is about. *Who’s the one in yellow?* somebody writes under the very first picture, and Grandma answers before anybody else can. *Mine.*

## A photograph as a tool

One photograph is held at a time. That one rule makes all the others: to get a ladder here and a bridge there you have to plan, and whoever is in the picture by accident comes along as well. That is where most of the jokes come from.

It would also be a dead end, because nothing you do could last. So a photograph can be given to somebody who wants it, and then what is in it stays. It is how the village fills up again, and at the end it is what counts: the lights in the lake are the photographs you gave away.

## Judging

- Sizes, angles and hiding are measured on outlines, as on foot.
- Every part of a sentence has its own light, and it fills from the moment you’re on the right track. A light that is stuck at three quarters means closer, not somewhere else. When you press the button anyway, the print says in red what is missing: *right one, wrong time*, or *only the one in the water*. The time is never given away before that, because looking through the finder is still searching, and pressing is an answer.
- After a third of a second the finder names the problem, but only one of three: too far, cut off, something in the way.
- A sentence that has just come true comes to the front by itself, so you never lose a picture because the wrong note was on top. One that is only half true leaves the note alone if you are busy with it.

## One thing at a time

The village was too empty once, and then it was full, and full was a mess: four people talking at the same moment, the town chat over them, a hint under them, corners round nine things in the finder, and no telling which of it mattered. More was not the problem. Everything at once was.

- **One of them talks.** Grandma goes first, then whoever has just stepped out of a photograph, then thanks, then somebody who can’t believe what they’re seeing, and small talk last. Small talk needs you to be close and to look at them, and it breaks off when she says something. The chat and the hints that only explain wait until it’s quiet.
- **Two of them act.** A photograph of the whole square used to bring a goose chase, a juggler, a shower and an opera at the same time. Now the two who matter most do what they do, and the others look on.
- **Whoever stands right in front of you gives way.** While you walk about, people nearer than two metres turn transparent, unless they are talking to you.
- **Corners only round what counts.** Yellow ones, the moment somebody in the picture makes one of the lights go on. If it is a crowd that counts, one frame goes round all of them. If nothing counts, there is one white frame, round the thing in the middle that would come along.
- **A question mark** stands over people who want something and haven’t been asked, the two nearest.
- **A pin** stands over the place the sentence is about, higher than anybody’s head, so that it points at a place and not at the person in front of it. At thirteen metres it goes and says *somewhere round here*. What happened there, when, and from which side to look is still the riddle; walking the wrong way for two minutes never was one.
- When the place is across the canal and the bridge isn’t there, the pin goes to the bridge first. It has to be photographed for every crossing, and a pin that points straight over the water doesn’t say so. Three times is enough to know it: after the third, the inspector passes it and it stays, until the water comes back for good.
- In a crowd of people out of a photograph, whoever stands between you and the others turns transparent earlier.
- A wish counts as heard after its first line. Nobody has to stand there until the end of it.
- After a sentence, the next one is whichever of the following four isn’t at the other end of the town.

## Hints in three steps

The first tells you where in her words, the second when, and with the second a piece of the film lights up, four corners on the ground show where to stand, and the dog runs ahead. The third marks who it was about in the finder. You can ask for them, and if you’ve been looking about in the right place for three quarters of a minute, she starts by herself. Whoever would rather be left alone sets *Show the way* to *When I ask*.

He isn’t a quest arrow with fur. When there is no hint to follow he runs about, sits down when you stand still and digs for what was lost, so that following him is already a habit when you need it.

## What walking is for

Walking had to be worth something between two sentences. The people of today react to whoever turns up next to them; there are about ninety such lines, and which ones you hear depends on where you were standing with whom. Fourteen lost things lie along the ways people take anyway. One of them gives a child in the photographs his name back.

## Something to take home

Three things were made for people who will never play it: then and now side by side on a card, the twelve-second film that repeats what you did, and a picture of yourself with somebody who was twelve sixty years ago.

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
