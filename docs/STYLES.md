# Styles

A style is one JSON file in `styles/`. Set `"style": "its-name"` in a plan to use it. Ask Claude to make one from a description, a brand, or videos you like: `/make-style`.

| Field | Meaning |
|---|---|
| `description` | One line on how it feels. |
| `colors` | `ground` (backdrop), `card`, `ink` (text), `muted`, `line`, `anchor` (the one brand colour), `onAnchor`, `good`, `bad`. All as `#RRGGBB`. |
| `font`, `weight` | A font that ships with HyperFrames; the build lists them if you pick another. |
| `radius` | Corner size in pixels. |
| `animation` | `light`, `medium` or `heavy`. |
| `tilt` | How much cards turn. 0 is flat, 1 is normal. |
| `reveal` | How titles arrive: `rise` or `roll`. |
| `glow`, `glowAt` | Strength (0 to 1) and place (such as `50% 50%`) of the backdrop glow. |
| `shadow` | Strength, 0 to 1. |
| `room` | `blur` and `darken` for the room behind text. |
| `sfx_levels` | Optional, such as `{"click": -41}`. |
| `rules` | Editing rules Claude follows for this style. |
| `references` | Library entries it was based on. |

The build stops if text would be hard to read on its background.
