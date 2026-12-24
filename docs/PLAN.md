# plan.json

A complete example is in [`examples/plan.json`](../examples/plan.json). Times are seconds from the start of the video.

## Top level

| Field | Default | Meaning |
|---|---|---|
| `duration` | required | Length of the edit. The last scene must end here. |
| `scenes` | required | In order, with no gaps or overlaps. |
| `source`, `output` | `clip.mp4`, `output.mp4` | Files. |
| `fps` | `30` | |
| `animation` | `medium` | `light`, `medium` or `heavy`. |
| `voice_lufs` | `-14` | Final voice loudness. |
| `face` | `[960, 1080]` | Face x, and the y that zooms hold still. |
| `pip_crop` | `{l:330, r:330, t:230, b:0}` | Pixels trimmed for the webcam box. |
| `sfx_levels` | `{click:-41, swoosh:-43}` | Mean level in dB. |

## Scene

| Field | Meaning |
|---|---|
| `id` | Lowercase letters, digits and dashes. Unique. |
| `start`, `end` | |
| `mode` | `webcam`, `pip` or `full`. |
| `layout` | See below, or `null`. |
| `title`, `title_at` | For `bullets`, `tiles`, `graph` and `statement`. |
| `transition` | A sound name from `sounds.json`, such as `swoosh`. |
| `focus` | `[on, off]`: softens the room. Use it when something sits behind the speaker. |
| `camera` | List of `{at, zoom, side, move}`. `side` is where the speaker goes: `left`, `center` or `right`. `move` is `cut`, `snap` or `slide`. Left out, the camera moves away from side text by itself. |
| `broll` | `{need, start, end, required, file}`. With `file: null` the build lists it as missing. |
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

## Item

`at` (appears), `text`, and optionally `out` (leaves), `strike_at` (gets crossed out), `color` (`blue`, `green`, `red`) and `sound` (such as `click`).

Icons: `record spark monitor text list check play export film terminal wave clock bolt sliders chat x`
