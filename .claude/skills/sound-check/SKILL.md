---
name: sound-check
description: Checks that the game's sounds are in stereo and in their place - each heard from the side its source is on as seen from the hero, quieter the farther off, and by default silent past the edge of the screen on a desktop. Reads every call, plays every sound and measures it in both ears, listens to the levels as they are played, and mends what breaks the rule. Use after ANY new or changed sound, after a change of the camera, the listener or `hearing.js`, and for "проверь звук", "стерео", "звук не с той стороны", "слышно издалека", "слышно за экраном".
---
# Sounds from their place

## The rule

1. **Side.** A sound of anything in the world comes from the side its source is on as seen from the hero: left of him louder in the left ear, right of him in the right one, the farther off the more, never in one ear alone (`src/utils/sound-side.js`). One that lasts goes on turning as he runs by it (`Side.follow`, `Side.own` and `turn`).
2. **Distance.** The farther its source, the quieter it is: full by him, falling all the way to the screen's edge (`src/utils/hearing.js`, `CFG.audio.hear`).
3. **Past the screen: silence, on a desktop, by default.** A phone shows so little of the world that there a sound dies away a quarter of the way past the edge. A sound that has to be heard from off the screen is an exception that flatline asked for: write it down with its reason at its call, in `hearing.js`'s header and in `AFAR` of `ears.mjs`, never on your own account. There is one so far: the cave's falling drops, heard all over it (`Hearing.nearBy`, `DRIP_HEAR`).
4. **In the middle on purpose**: what the hero does himself (steps, a jump, his death, what he holds or stands on), the page's own (a click), the air of a level (the cave's rumble, the night).

So a new sound takes `near` and `x`, is let out through `Side.at(inst.sides, x).out` (never right to `ctx.destination`), plays nothing at `near <= 0`, and is called with

- the forest, the menu, ready: `Sound.playIt(sound, Sound.heard(sound, x, y, CFG.audio.hear.step), x)`
- the cave: `CaveSound.playIt(inst.caveSound, CaveSound.nearOf(heroFocus(inst), x, y, SPLASH_HEAR), x)`

both with the place of the source itself, not of the hero or the screen's middle.

## The check

The server of the `game-test` skill (`serve.mjs`, port 3015), then, all at once (about a minute):

| Script | What it tells |
|---|---|
| `calls.mjs` | the code: a sound with a place called without it, a loudness not worked out by the rule, one place for the side and another for the loudness, a sound with no place that is not known to belong in the middle (needs no server) |
| `ears.mjs [part of a name]` | every sound with a place really played, by an offline audio context, by his left, by his right, far off and past the screen, and measured in both ears, each case with the same luck, so two of them differ by the place alone; `PHONE=1`: as on a phone |
| `live.mjs [scene] [seconds]` | a level played: every sound begun followed to the way out — from a side or in the middle; the loudness just inside and just past each edge of the screen |

Run `live.mjs` for both levels (`lesson-forest.0`, `lesson-cave.0`). They are in `${CLAUDE_SKILL_DIR}/scripts`.

All must come out so: the first four lists of `calls.mjs` are empty, `ears.mjs` has nothing at fault, `live.mjs` shows no `??` that is not explained and no `XX`. Then:

1. Look at each finding in the code before it is called a fault. `handed on`: see that the module that works the loudness out keeps the rule. `??`: one that was each time right by him goes out in the middle too: run it again with him farther off.
2. Mend the fault where it is, not in the list: `RIGHT` and `MIDDLE` in the scripts are only for sounds that belong there by point 4, each with its reason.
3. Run the same script again.
4. Report in Russian: how many sounds were checked, which broke which point, what was mended, what is an exception and why.

## Pitfalls

- A test page is headless and mutes its way out: what is measured is the graph, not a speaker. What a phone's or a computer's own speakers do with a side only a person hears: with one speaker, or with "mono audio" on in the system's settings, there is none.
- A sound recorded in stereo goes through the panner as mono; do not turn that off (`sound-side.js`).
- The soil of the cave's hall muffles what is on its other side: `ears.mjs` listens far from any level for that reason.
- The loudness is by the screen: a check of distance must give the listener a `view`, or the old reach in px is taken instead.
