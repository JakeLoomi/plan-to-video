# plan.json

Complete examples, one per format, are in [`examples/`](../examples). Times are seconds from the start of the video.

## Top level

| Field | Default | Meaning |
|---|---|---|
| `duration` | required | Length of the edit. The last scene must end here. |
| `scenes` | required | In order, with no gaps or overlaps. |
| `format` | `talking-head` | `talking-head`, `faceless` or `demo`. |
| `style` | `calm-dark` | A file in `styles/`, or a path to your own. |
| `source` | `clip.mp4` for talking head | The recording. For the other formats it is optional: a voiceover, or `null` for silence. |
| `output` | `output.mp4` | |
| `story` | none | Promise and beats that tie script, picture, edit and music together. See [STORY.md](STORY.md). Expected over 30 seconds. |
| `references` | none | Library entries the plan draws on. `review.mjs` asks for at least one. |
| `captions` | `off` | Live captions. `webcam`: only while the speaker fills the screen. `always`: the whole video. `off`: none. |
| `transcript` | `transcript.json` | Word timings for the captions. Correct misheard words here. |
| `fps` | `30` | |
| `animation` | from the style | `light`, `medium` or `heavy`. |
| `voice_lufs` | `-14` | Final voice loudness. |
| `face` | `[960, 1080]` | Face x, and the y that zooms hold still. |
| `pip_crop` | `{l:330, r:330, t:230, b:0}` | Pixels trimmed for the webcam box. |
| `sfx_levels` | from the style, else `{click:-41, swoosh:-43}` | Mean level in dB. |

## Scene

| Field | Meaning |
|---|---|
| `id` | Lowercase letters, digits and dashes. Unique. |
| `start`, `end` | |
| `mode` | `webcam`, `pip` (default) or `full`. Faceless and demo videos are always `full`. |
| `layout` | See below, or `null`. |
| `title`, `title_at` | For `bullets`, `tiles`, `graph` and `statement`. |
| `transition` | A sound name from `sounds.json`, such as `swoosh`. |
| `focus` | `[on, off]`: softens the room. Use it when something sits behind the speaker. |
| `camera` | List of `{at, zoom, side, move}`. `side` is where the speaker goes: `left`, `center` or `right`. `move` is `cut`, `snap` or `slide`. Left out, the camera moves away from side text by itself. |
| `broll` | `{need, start, end, required, file}`. A video or an image; an image gets a slow push. With `file: null` the build lists it as missing. |
| `captions` | `true` or `false`, to turn captions on or off for this scene only. |
| `fallback_mode` | Mode to use while the b-roll is missing. |

## Layouts

| Layout | Use | Extra fields |
|---|---|---|
| `bullets` | Short list | item `icon` |
| `tiles` | Steps, or two things compared | scene `connector`: `arrow` or `vs`; item `icon` |
| `graph` | Bars | item `value`; scene `unit`, `note` |
| `statement` | One big line | item `swap` (items share a line), `size: "small"` |
| `behind` | Huge words behind the speaker | item `side`: `left` or `right`; none means centred |
| `float` | Cards around the speaker | item `icon` and `slot`: `lt lm lb rt rm rb` (left/right, top/middle/bottom); or `kind`: `editor` (with `slot`) or `clutter` (with `full_at` and `out`) |
| `title` | Title or end card | item `size: "small"`, or `logo` with an image path |
| `device` | A product screen with a moving camera | scene `device`: `phone`, `browser` or `plain`; see below |

### Device items

Mix these in time order. Points are `[x, y]` on the screen, from 0 to 1.

| Item | Effect |
|---|---|
| `{at, file, enter}` | Shows a screen: an image or a recording. `enter` is `fade`, `slide` or `sheet`. |
| `{at, need}` | A placeholder for a screen you do not have yet. The build lists it. |
| `{at, zoom, to}` | Moves the camera so `to` is in the middle. `zoom: 1` shows the whole device. |
| `{at, tap}` | Marks a tap. |
| `{at, text}` | A line beside the device. With words, the device moves to the right. |

## Item

`at` (appears), `text`, and optionally `out` (leaves), `strike_at` (gets crossed out), `color` (`good`, `bad`, `anchor`) and `sound` (such as `click`).

Icons: `record spark monitor text list check play export film terminal wave clock bolt sliders chat x`
