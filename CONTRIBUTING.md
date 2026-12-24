# Contributing

The goal is premium video from any AI, free for everyone. A change is worth merging if it makes the next video **better**, or the project **smaller**.

## What gets merged
- **One improvement per pull request**, with proof: a before and after frame for anything visual.
- **Knowledge in the right place.** Code can check it: a rule in `review.mjs`. It is a look: `styles/`. It was seen in a video: `references/`. It takes judgement: `docs/QUALITY.md`.
- **Lean.** No new dependency, setting or layout unless something real needs it. Removing code is a welcome contribution.
- `npm test` passes.

## Adding music or an effect
Add it to `references/sound.json`. Read the licence at its source, not on a list, and put the date in `checked`. Links only: no audio files. `node sound.mjs check` must pass.

## Good first improvements
- Add references. The library is small, and everything else depends on it.
- Report a weak video: open an issue with a frame and say why it feels cheap.
- Turn a repeated complaint into a rule in `review.mjs`.
- Vertical video, Mac and Linux testing, and richer faceless visuals.

The most useful thing you can add is a **reference**: tagged notes on a video worth learning from. More good references mean better styles for everyone.

## Add a reference
**No code:** open an issue with the "Suggest a reference" form.

**With an AI agent:** keep the video file on your computer and ask it to add the reference (`/add-reference` in Claude Code). Then open a pull request with the one new file in `references/library/`.

Rules:
- Link to the original. Never upload the video, frames, music or transcript.
- Describe the work in your own words. No personal remarks about the people in it.
- Only tag what you saw or measured.
- One video per file. `npm test` must pass.

## Add a style
Add one file to `styles/` and include a screenshot in the pull request. Do not name it after a person or brand.

## Change the code
Keep it small. Add a scene to a file in `examples/` if you add a layout, and run `npm test`.

Code is shared under the MIT licence. References and styles you add are shared under CC0, so anyone can use them.
