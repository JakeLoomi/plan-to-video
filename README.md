# Talking-head editor

Turn one recording of you talking into an edited 16:9 YouTube video, with [Claude Code](https://claude.com/claude-code) as the editor and [HyperFrames](https://github.com/heygen-com/hyperframes) as the renderer.

![A graphic made by the editor](docs/preview.png)

You record. Claude transcribes the clip on your computer, plans the edit and shows it to you as a table. Once you approve, it renders the video.

- Graphics appear on the word you say
- Words and cards can sit behind you, and the camera makes room for them
- Your voice is levelled for YouTube, with a few very quiet sound effects
- Everything about the edit lives in one readable file, `plan.json`

## Set up

You need [Node 22.19+](https://nodejs.org), [Python 3.10+](https://python.org), [FFmpeg](https://ffmpeg.org/download.html) and Claude Code.

```sh
npm install
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements.txt   # Windows
.venv/bin/python -m pip install -r requirements.txt       # macOS, Linux
```

The speech and cutout models download the first time they are used.

## Edit a video

1. Put your recording in this folder as `clip.mp4`.
2. Open the folder in Claude Code and run `/edit-talking-head`.
3. Check the plan, then approve it.

Ask for changes in plain words: "cross out the 8", "calmer camera", "use my screen recording at 0:46".

## Do it by hand

```sh
.venv/Scripts/python transcribe.py clip.mp4        # word timings -> transcript.json
# write plan.json: see docs/PLAN.md and examples/plan.json
node build.mjs --check                             # validate the plan
node build.mjs                                     # build the project in video/
npx hyperframes render video -o output.mp4 -q high
```

## What is where

| File | Purpose |
|---|---|
| `.claude/skills/edit-talking-head/` | The workflow Claude follows |
| `docs/STYLE.md` | Editing, colour, sound and recording rules |
| `docs/PLAN.md` | Every field in `plan.json` |
| `templates.mjs` | Layouts, icons and colours |
| `build.mjs` | Plan to HyperFrames project |
| `sounds.json` | Sound effects and their sources |

## Good to know

- Your footage, transcripts and renders are ignored by git.
- Transcription and rendering run on your computer. Claude Code sends Anthropic what Claude reads, including the transcript and the frames it looks at.
- HyperFrames collects usage telemetry. Turn it off with `npx hyperframes telemetry disable`.
- The first build of a clip is slow, because the speaker is cut out frame by frame. Later builds reuse it.
- It has only been used on Windows so far, and only makes 1920x1080 video.

## Licence

Code: [MIT](LICENSE). Sound effects: CC0, with sources in [`sounds.json`](sounds.json). HyperFrames, FFmpeg, GSAP and the models have their own licences.
