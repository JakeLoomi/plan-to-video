---
name: add-reference
description: Study a video and add it to the shared reference library with tags. Use when the user wants to add, tag or analyse a reference video.
---

# Add a reference

1. You need a local copy of the video, its title, creator and link. Ask for what is missing. Never guess a link, and do not download the video.
2. If it has speech: `.venv/Scripts/python transcribe.py <video> <temp folder>/t.json` (`.venv/bin/python` on macOS and Linux).
3. `node refs.mjs add <video> --title "..." --creator "..." --category <one> --url <link> --transcript <temp folder>/t.json`. It measures the video and leaves the judgement as TODO.
4. Watch it: view frames across the whole video, look closely at the first 15 seconds, and read the transcript.
5. Replace every TODO. `node refs.mjs tags` lists the choices. Use one to four tags per group and only what you saw or measured. For `pace`, weigh `changes_per_min` and `words_per_min` together.
   Write notes in your own words, under 600 characters each. No transcript text, no frames. `borrow` and `avoid` should be usable by an editor.
6. `node refs.mjs check`, then `node refs.mjs search` with words a user might say, and confirm the entry comes up.
7. If the user wants to share it, help them open a pull request with that one file. Ask before pushing.

If a tag is missing, add it to `references/tags.json` with aliases. Prefer an alias over a new tag.
