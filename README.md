# Plan to video

A free, open source video editor run by [Claude Code](https://claude.com/claude-code). Describe the video you want. Claude plans it, shows you the plan, and renders it with [HyperFrames](https://github.com/heygen-com/hyperframes).

![A product demo frame made with this project](docs/preview.png)

| Format | You bring | You get |
|---|---|---|
| **Talking head** | One recording of yourself | An edit with graphics, words behind you and calm camera moves |
| **Faceless** | A voiceover or script | Titles, lists, steps, numbers and graphs in time with the words |
| **Product demo** | Screenshots or screen recordings | A launch film with a camera that pushes in on each action |

## Set up

You need [Node 22.19+](https://nodejs.org), [Python 3.10+](https://python.org), [FFmpeg](https://ffmpeg.org/download.html) and Claude Code.

```sh
npm install
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements.txt   # Windows
.venv/bin/python -m pip install -r requirements.txt       # macOS, Linux
```

The speech, voice and cutout models download the first time they are used.

## Use it

Open the folder in Claude Code.

- `/make-video`: put your recording or screens in the folder and say what you want. You approve a plan before anything renders.
- `/make-style`: describe your look, share your brand colours, or point at videos you like.
- `/add-reference`: study a video and add it to the library.

Live captions are a switch: off, only while you fill the screen, or always. Ask Claude, or set `captions` in the plan.

Then ask for changes in plain words: "calmer camera", "cross out the 8", "use my screen recording at 0:46".

## Styles

Three to start from: `calm-dark`, `product-black` and `warm-paper`. A style is one small file covering colours, type, motion and editing rules. See [docs/STYLES.md](docs/STYLES.md).

## The reference library

Tagged notes on videos worth learning from, built by everyone who uses this. When you ask for "fast, educational, dark", Claude searches it and uses what those videos do well.

```sh
node refs.mjs search "fast educational talking head, dark"
```

It is small today. [Add one](CONTRIBUTING.md): it takes a link and a few tags.

## Do it by hand

```sh
node build.mjs examples/demo.json --check                      # validate a plan
node build.mjs examples/demo.json                              # build it in video/
npx hyperframes render video -o output.mp4 -q high
```

Every plan field is in [docs/PLAN.md](docs/PLAN.md), and editing and recording advice is in [docs/CRAFT.md](docs/CRAFT.md).

## Good to know

- Your footage, screens, transcripts and renders are ignored by git when they are in the main folder or `media/`.
- Transcription and rendering run on your computer. Claude Code sends Anthropic what Claude reads, including transcripts and the frames it looks at.
- HyperFrames collects usage telemetry. Turn it off with `npx hyperframes telemetry disable`.
- The first build of a talking-head clip is slow, because the speaker is cut out frame by frame.
- Videos are 1920x1080. Vertical videos are not supported yet, though the library accepts them as references.
- Rendering has only been tried on Windows so far.

## Licence

Code: [MIT](LICENSE). References, styles and sound effects: CC0; sound sources are in [`sounds.json`](sounds.json). HyperFrames, FFmpeg, GSAP and the models have their own licences.
