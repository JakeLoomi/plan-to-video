# Plan to video

A free, open source skill that lets your AI make premium videos. Describe what you want. It studies references, plans the edit, checks its own work, and renders with [HyperFrames](https://github.com/heygen-com/hyperframes).

**Early version.** The foundations are solid and the output is still improving. [Help make it better](CONTRIBUTING.md).

![A product demo frame made with this project](docs/preview.png)

| Format | You bring | You get |
|---|---|---|
| **Talking head** | One recording of yourself | An edit with graphics, words behind you and calm camera moves |
| **Faceless** | A voiceover or script | Titles, lists, steps, numbers and graphs in time with the words |
| **Product demo** | Screenshots or screen recordings | A launch film with a camera that pushes in on each action |

## Why this exists

Good editing is mostly knowledge: when to cut, what to show, when to stay still. That knowledge should not sit behind another monthly bill. If you already pay for an AI agent, it should be able to edit your videos too.

So this gives your AI the knowledge and the tools, in the open, where anyone can improve them.

## How it works

```mermaid
flowchart TD
  L[(Shared library of references)] --> C
  A[Your recording, script or screens] --> C[Plan the story: words, picture, edit, music]
  C --> E{You approve?}
  E -- change it --> C
  E -- yes --> F[Build and render on your computer]
  F --> G[Your feedback]
  G -- what it learned --> L
```

1. **It draws on references.** Your AI searches a tagged library of notes on videos that work, and reads only the few that fit.
2. **It plans the whole film at once.** Script, picture, edit and music sit on one timeline, so they build and turn together. See [docs/STORY.md](docs/STORY.md).
3. **It checks itself.** `review.mjs` flags the usual signs of a lazy video: blank screens, text gone too soon, restless cameras, graphs with no source.
4. **You decide.** Nothing renders until you approve the plan, and you ask for changes in plain words.

**Does it train an AI?** No. Your AI model stays the same. It gets better notes to work from, a bit like giving an editor a better reference shelf. That means an improvement helps everyone as soon as it is merged, with any capable AI, and nobody's footage is collected.

## Goals

- **Become the best video editor you can run with one AI subscription.** It is not there yet.
- **Many styles, not one look.** Talking head, faceless and product demos today. More as people add them.
- **Premium, not slop.** Every weak result should become a rule, a style note or a reference, so it does not happen twice.
- **Lean.** A few small scripts, one plan file, and knowledge loaded only when needed, however large the library grows.
- **Free and open.** No account, no paid tier, no footage uploaded to us.

You can help without writing code: [add a video worth learning from](CONTRIBUTING.md), or report a result that looks cheap.

## Set up

You need [Node 22.19+](https://nodejs.org), [Python 3.10+](https://python.org), [FFmpeg](https://ffmpeg.org/download.html) and an AI agent that can read files and run commands.

```sh
git clone https://github.com/JakeLoomi/plan-to-video
cd plan-to-video
npm install
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements.txt   # Windows
.venv/bin/python -m pip install -r requirements.txt       # macOS, Linux
```

The speech, voice and cutout models download the first time they are used.

## Use it

Open the folder in your AI agent and ask for a video. [AGENTS.md](AGENTS.md) tells it where to start. If yours does not read that file by itself, ask it to. It has been used with Claude Code so far, where these commands also work:

- `/make-video`: put your recording or screens in the folder and say what you want. You approve a plan before anything renders.
- `/write-script`: turn an idea or a rough draft into a script, planned together with its visuals, pace and music.
- `/make-style`: describe your look, share your brand colours, or point at videos you like.
- `/add-reference`: study a video and add it to the library.

Live captions are a switch: off, only while you fill the screen, or always. Ask for them, or set `captions` in the plan.

Then ask for changes in plain words: "calmer camera", "cross out the 8", "use my screen recording at 0:46".

## Styles

Three to start from: `calm-dark`, `product-black` and `warm-paper`. A style is one small file covering colours, type, motion and editing rules. See [docs/STYLES.md](docs/STYLES.md).

## The reference library

Tagged notes on videos worth learning from, built by everyone who uses this. When you ask for "fast, educational, dark", your AI searches it and uses what those videos do well.

```sh
node refs.mjs brief "fast educational talking head, dark"
```

It has 23 videos so far, 20 of them outliers that did 3 to 30 times better than usual for their channel. [Add one](CONTRIBUTING.md): it takes a link and a few tags.

## Music and sound effects

A tagged catalogue of popular tracks and effects: what they suit, how loud to set them, and what you must do to use them. Links only, no audio.

```sh
node sound.mjs "calm tutorial"
```

It also lists famous "free" tracks that are not free. See [docs/SOUND.md](docs/SOUND.md).

## Do it by hand

```sh
node build.mjs examples/demo.json --check                      # validate a plan
node review.mjs examples/demo.json                             # check its quality
node story.mjs examples/script/story.json                      # see a script as one timeline
node outliers.mjs @channel                                     # find videos worth studying (needs yt-dlp)
node build.mjs examples/demo.json                              # build it in video/
npx hyperframes render video -o output.mp4 -q high
```

Every plan field is in [docs/PLAN.md](docs/PLAN.md), and editing and recording advice is in [docs/CRAFT.md](docs/CRAFT.md).

## Good to know

- Your footage, screens, transcripts and renders are ignored by git when they are in the main folder or `media/`.
- Transcription and rendering run on your computer. Your AI agent sends its provider what it reads, including transcripts and the frames it looks at.
- HyperFrames collects usage telemetry. Turn it off with `npx hyperframes telemetry disable`.
- The first build of a talking-head clip is slow, because the speaker is cut out frame by frame.
- Videos are 1920x1080. Vertical videos are not supported yet, though the library accepts them as references.
- Rendering has only been tried on Windows so far.

## Licence

Code: [MIT](LICENSE). References, styles and sound effects: CC0; sound sources are in [`sounds.json`](sounds.json). HyperFrames, FFmpeg, GSAP and the models have their own licences.
