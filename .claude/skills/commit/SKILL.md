---
name: commit
description: How a commit of this project is made - the message with the list of flatline's tasks in English, what never goes in, the checks before it and the push. Use whenever a commit is made here - "commit", "push", "залей", "заливай", "залей все в конце".
---
# Commits

"Залей" (in any form) means: commit everything that is done and push it straight to `origin/main`. Never commit or push without being asked.

## Before it

1. `git status --short` and `git diff --stat`: every changed file belongs to the work; nothing left over from a test.
2. The checks of the `game-test` skill have run on the last state of the code (at least `smoke.mjs`) and `npx vite build` passes (into the scratchpad with `--outDir`).
3. If the look or the shape of the cave's start changed: `npm run cave-peek` (the forest shows a ready picture of it), its files go in too.
4. No zip or other archive, no `.env`, no test handles, no personal data. Archives are in `.gitignore`; keep them there.

## The message

1. First line: a short summary of what changed for the player, by area (`forest: …; cave: …; hero: …`), in English, lower case, no full stop.
2. An empty line, then `Tasks by flatline:` and **the list of the tasks flatline gave that this commit does, translated into English** — every one of them, in the order given:
   - one line a task, `- [x]` when it is done, `- [ ]` when it is not done or done in part (say what is missing);
   - keep flatline's own number when the task had one (`- [x] 22. …`);
   - translate the meaning of the task as it was asked, short and plain; do not swap it for a description of the code;
   - tasks added while the work went on belong to the list too.
3. An empty line, then the attribution line given in the session's reminder (`Co-Authored-By: …`).

Write the message to a file and use `git commit -F <file>`, so that quotes and line breaks survive.

```
forest: a cave with uneven earth walls; hero: scratches one leg with the other when idle

Tasks by flatline:
- [x] 22. Make the cave's floor in the forest level more natural, not perfectly even
- [x] 25. Give the hero an idle animation: at random moments he scratches one leg with the other

Co-Authored-By: …
```

## After it

`git push origin main` (never with force), then check with `git status -sb` that nothing is left and the branch is level with `origin/main`. Tell the user in Russian what went in.
