---
name: visual-check
description: Takes the list of flatline's requests and checks every one of them in the running game in a browser, by looking at pictures - brings about the very thing asked for, takes screenshots (a series for a movement), reads them, mends what does not show as asked, and reports a verdict for each. Use before ANY task that changes behaviour or the look is called done, before a commit of such tasks, and for "проверь визуально", "проверь все задания", "проверь в браузере", "ты это проверил?".
---
# Every request looked at in the game

A task that changes behaviour or the look is done once the model itself has **seen** in a picture that the game does what was asked. Numbers, logs, a clean smoke test and code that reads well go along with that and never stand in for it.

Arguments: a list of requests, their numbers, or nothing (then: everything asked for since the last commit).

## 1. The list

- Given with the call: take that one.
- Else gather it: `node .claude/skills/visual-check/scripts/asks.mjs [since]` prints what the user wrote in the newest session of this project since the last commit, or since a time (`2027-01-01T10:00`), messages sent in the middle of the work too. Already pushed tasks are checked again by giving the time of the commit before them. What it prints is the source, not a summary of the conversation: a summary loses requests. Another session in the same project may be the newest one: see that the list is this one's, else give its file (`SESSION=path`).
- Split a message with several wishes into one line each, in the user's order and with their own number if it had one. Questions and "commit it" are no lines of the list. A later request that changes an earlier one: only the later is checked.

Write for each line, before running anything:
1. **What must be seen**, in the user's words, as something a picture can show or refute ("the birds on the left of the bomb go left, those on the right go right"; not "the birds work").
2. **What brings it about**: the real cause if it can be had (the bomb falls), else the same call the game makes. Where the hero stands, so that he does not scare off or hide what is looked at.
3. **Where else it shows**: the menu, a phone upright and on its side, the other place of the same kind (both bomb trees, both ends of the level).

Show the user the list with ☐, tick it as it goes on.

## 2. Run and look

Servers, `kit.mjs` and the pitfalls are in the `game-test` skill; for a phone see `mobile-check`, for what looks right `level-art`. Write the probes into the session's temp folder, one a request or one for a few at the same place, each done in about a minute; run two or three at once. `scripts/film.mjs` takes the pictures:

```javascript
import * as Kit from '<project>/.claude/skills/game-test/scripts/kit.mjs'
import { film } from '<project>/.claude/skills/visual-check/scripts/film.mjs'
await Kit.run(async (page, errors) => {
  await Kit.open(page, Kit.FOREST)
  await page.evaluate(() => {
    const { earTrees: { trees: [tree] }, heroInst } = window.__forest
    heroInst.character.moveTo(tree.x - 330, tree.groundY - 60)
  })
  await Kit.sleep(2500)
  await film(page, 'bomb', {
    start: () => { window.__forest.spikyTomatoes.tomatoes[0].state = 'fall' },
    at: () => { const { x, groundY } = window.__forest.earTrees.trees[0]; return { x, y: groundY - 120 } },
    size: { w: 560, h: 320 },
    times: [0.4, 0.6, 0.8, 1.1, 1.6, 2.4],
    slow: 0.4
  })
  Kit.say(`errors: ${errors.join(' | ') || 'none'}`)
}, { view: { width: 1440, height: 820, deviceScaleFactor: 2 } })
```

- **A movement or a behaviour**: a series over its whole course, from before its start till it has come to rest, slowed down if it is quick. **A look**: one picture close up and one of the whole screen.
- `film` says so when the place was off the screen: the hero has to stand near enough for the camera to show it.
- **Open every sheet with Read and look at it**, the place close up: an ant or a root cannot be judged on a picture of the whole screen. A picture taken and not opened is no check.
- Compare it with the line's "what must be seen", and with the user's own picture if they sent one. Look also at what nobody asked about: something cut off, hanging in the air, drawn over another, a jump between two pictures.
- What goes by chance (birds, flies, where things stand) is seen at least twice.
- A picture that does not show the thing (it was off the screen, hidden by the thought cloud, scared off by the hero, two causes at once) proves nothing either way: set it up otherwise and take it again. Do not go by the numbers instead.
- Something looked at **before** a later change of the same code, were it only a number, is looked at again after it.

## 3. What is not as asked

Mend it, wait about 4 s, take the same pictures again, look. It is ticked only after that. If it cannot be mended or the request can be read in two ways, it stays ◐ with the reason.

## 4. Report

In Russian, files named, no code. One line a request, in the order of the list:

- ☑ seen: what the picture showed, and where (computer, phone upright, on its side, menu)
- ◐ in part: what was seen, what was not and why
- ☐ not as asked, or not checked

Never "all checked" if one line was not: a request only numbers speak for is ◐. What a browser here cannot show is named by itself: a real phone, sound, a 120 Hz screen, the computer's sleep. A task with nothing to look at (a bot, a script, a rule) is checked by its own means and told as such.

Stop the servers you started, by their pids.
