# Fonts

Both fonts are open source, under the SIL Open Font License 1.1 (see [OFL.txt](OFL.txt)).

| File | Made from | Changes |
| --- | --- | --- |
| `round.woff2` | Chiron GoRound TC 1.002 | Cut down to the characters the game uses, weights limited to 500-900, Chinese commas and full stops moved to where Simplified Chinese puts them |
| `hand.woff2` | LXGW WenKai Medium 1.501 | Cut down to the characters the game uses |

`tools/sculpt/fonts/title-glyphs.ttf` holds the letters of the title from Chiron GoRound TC, which the title models are sculpted from.

To rebuild them after adding text to the game: `python3 tools/fonts/build.py <Chiron GoRound TC> <LXGW WenKai Medium>`.
