---
name: write-script
description: Write, improve or diagnose a video script as one unit with its visuals, editing and music. Use when the user has an idea, notes, a draft or a recording and wants a script, a structure, a better hook, or to know why a video drags.
---

# Write a script

Read `docs/STORY.md` first. The result is a story: beats that carry words, picture, energy and music together.

## New script
1. **Ask only what you cannot infer:** who is it for, what should change for them, and what real material the user has (a story, a number, a screen, an object). Real material decides the script.
2. **Draw on references:** `node refs.mjs brief "topic, format, feel"`. Say which shape you are borrowing and why. Never copy lines.
3. **Agree the top first.** Offer the promise and two or three different hooks, each with its opening image. Wait for a choice. Do not write the full script before this.
4. **Lay out the beats** in `story.json` with `role`, `shows`, `energy`, `music`, `asks` and `answers`. Join them with "but" and "so".
5. **Write the lines** in the user's voice. If there is a transcript of them talking, match their words and sentence length.
6. `node story.mjs story.json`. Fix what it finds, or say why it stays.
7. Read it as the viewer. At each beat ask: why would I stay? Cut any beat with no answer.
8. Show the user the table and the script. After their OK, record it, or go on with `make-video`.

Never invent facts, figures, quotes or personal stories. Mark gaps `[NEED: ...]` and list them.

## Existing script or recording
Map it to beats as it is, using `transcript.json` for real start times. Run the check, then diagnose from the top down: promise, question, order, moments, lines. Give the one change that matters most first. Keep what is good, and keep the speaker's voice.

If it is already recorded, prefer fixes that need no new recording: reorder, cut, or carry a missing beat with a picture. Then list any lines worth recording again.
