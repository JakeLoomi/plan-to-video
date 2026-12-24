# Contributing

The most useful thing you can add is a **reference**: tagged notes on a video worth learning from. More good references mean better styles for everyone.

## Add a reference
**No code:** open an issue with the "Suggest a reference" form.

**With Claude Code:** put the video file anywhere on your computer and run `/add-reference`. Then open a pull request with the one new file in `references/library/`.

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
