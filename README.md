# Logic Quest

Interactive logic apps for ages 6–9 by LearnFun.

## Adding another app

Every app lives in its own folder and never edits another app's folder. That keeps new apps from clashing with old ones.

| App | Folder | Saved-progress key |
|---|---|---|
| 1 | `app1-mix-up/` | `lq-app1` |
| 2 | `app2-<name>/` | `lq-app2` |
| 3 | `app3-<name>/` | `lq-app3` |

1. Copy what you need (pictures, `audio.js`, `ui.js`) into the new folder. Do not link to files inside another app.
2. Change the progress key in the new `ui.js`, or the two apps will overwrite each other's stars. `lq-audio` (sound settings) is shared on purpose.
3. Only these shared files change: add the app to `index.html`, `sitemap.xml` and the table above. `index.html` goes straight to App 1 for now; turn it into a launch page when App 2 arrives.
4. Run `git pull` before you start and before you push.

## App 1: Glim and the Great Mix-Up (`app1-mix-up/`)

Topic: deduction with clue grids ("who has what?"). All puzzles, characters and art are original.

| Stop | What the child does |
|---|---|
| Hat Muddle | Guesses, counts tries, then sees how clues help |
| Clue Wind | Blows away pictures that break a clue until one is left |
| Thought Bubbles | Finds the One Left and One Each rules; the bubbles turn into a grid |
| The Clue Grid | I do, we do, you do |
| Cosy Cove, Windy Pier, Lighthouse Hill, Into the Fog | 33 puzzles: easy 9, medium 10, hard 10, boss 4 |
| Puzzle Maker | Writes a puzzle that has exactly one answer |

Extras on the map: endless new puzzles, mixed review, word corner and jam.

## Run it

```
python -m http.server 5190 --bind 127.0.0.1 --directory logic-quest
```

Then open http://localhost:5190/app1-mix-up/. There is no build step. Tone.js and the font load from a CDN.

## Files

- `js/logic.js` solver, hints and puzzle generator (no page code)
- `js/content.js` friends, items, clue wording and all questions
- `js/ui.js` Glim, clue cards, the grid; `js/play.js` the five question types; `js/app.js` the flow, map and teacher view
- `js/audio.js` instruments, groove and voice

## Checks (`tools/`, not needed on the live site)

- `node tools/test-puzzles.js` proves each question has one answer and can be solved step by step. Add `show` to print every solution.
- `tools/harness.html` plays the whole app at five screen sizes and lists errors and overflow.
- `tools/loadtest.js` times any picture that is blank when its screen opens. The result should be none. Add new pictures to the list in `art` (`js/ui.js`) so they load before play starts.
- `python tools/render-server.py` and `tools/studio.html` rebuild the 3D art.

When you deploy, check that the canonical links, `og:image` and `sitemap.xml` match the real address. They assume `https://learnfun.in/logic-quest/`.
