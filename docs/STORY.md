# Script and flow

A video is one thing, not four. Script, picture, edit and music each carry part of the same moment. Plan them on one timeline, called the **story**, before writing lines or choosing layouts.

## From big to small
Work in this order. Do not polish a lower level while a higher one is wrong.

1. **Promise.** One sentence: what will the viewer have at the end that they did not have before? If it takes two sentences, it is two videos.
2. **Question.** What keeps them watching? There is a gap between what they think and what is true. The video closes it.
3. **Beats.** The moves that get there. Join them with "but" and "so". If the only word that fits is "and then", the beat can be cut or moved.
4. **Moments.** What is seen and heard in each beat.
5. **Lines.** Written last, for the ear. Short sentences, one idea each, words the speaker really uses.

## Beats
| Role | Its job |
|---|---|
| `hook` | Create the gap: a scene, a surprising object, a claim. No greeting. |
| `promise` | Say what they will get. It can be inside the hook: set `"promises": true`. |
| `context` | The least they need to follow the rest. |
| `step` | One move forward. |
| `proof` | Show it is true: the document, the test, the number and its source. |
| `turn` | Expectation breaks. The obvious answer fails, or the stakes change. |
| `payoff` | Answer the question from the hook, plainly. |
| `close` | What it means, or what to do next. Then stop. |

Not every video needs every role. Most need a hook, a turn and a payoff.

## Shapes that work
- **Investigation:** scene from the climax → who and why → clues, each raising a new question → the truth → what it changed.
- **Ladder:** the confusing word → level 1 → level 2 → level 3 → a real example using all three. Each level is built from the last, in the same diagram.
- **Failed fix:** the goal → the obvious way, failing → the unlikely way → it works → cost and consequence.
- **Object story:** hold up a thing that is not what it seems → where it came from → what made it win → look at it again.
- **Countdown journey:** set the rule of the trip → go stage by stage, each stranger → arrive → look back at the whole map.
- **List:** only if the items build. Put the second best first and the best last, and give each its own proof.

## One moment, four tracks
Decide what leads. The other three support it or get out of the way.

| The moment | Words | Picture | Edit | Music |
|---|---|---|---|---|
| Hook | Concrete, present | The real thing, close | Quick, then a hold | Silence or a low pulse |
| Explaining | Lead | One diagram that grows | Slow; change only when the idea does | Low |
| Building to a turn | Shorter sentences | Closer, more detail | Faster | Build |
| The turn | One plain line | One image | Stop and hold | Cut to silence |
| Payoff | Few words | Lead: show the result | Let it play | Full |
| Close | Slower | Wide, or back to the first image | Long hold | Low, then out |

- **Say it or show it.** If the picture makes the point, cut the sentence. If the sentence needs a picture, delay it until the picture is there.
- **Silence is a cue.** Dropping the music makes the next line matter. Once or twice in a video.
- **Change together, on purpose.** When section, picture and music all change at once, the viewer feels a new chapter. Save it for one.
- **Contrast makes energy.** A quick stretch only feels quick after a slow one.
- **Come back.** Repeat one image, phrase or tune from the hook in the payoff.

## Numbers to check against
From 30 videos that far outperformed their own channels (December 2026). They describe these videos. They do not prove what made them work.
- A section lasts about 80 seconds, or a tenth of the video. One in ten runs over 160 seconds.
- Speech is around 160 words a minute, from about 90 to 260. Calm documentaries sit near 140, fast lessons above 200.
- Only 3 of 30 open with a greeting.
- Replays do not fade through the middle: viewers go back to the point about halfway as often as to the opening. Put something worth finding there.

## Premium without a face
The best faceless videos rarely rely on words on cards. They show **evidence**: satellite pictures, documents with the key line marked, old footage, an object in the hand, a cutaway that opens up. And they keep **one world**: the same map, model, light and type from start to finish. Choose the world first, then place each beat inside it.

## The file
`story.json` while writing, or `"story"` inside `plan.json`. Check it with `node story.mjs <file>`.

```json
{
  "promise": "You will know which of the three AI tools to use, and when",
  "wpm": 160,
  "beats": [
    { "role": "hook", "promises": true, "energy": 4, "music": "low", "line": "The words to be spoken", "shows": "What is on screen", "asks": ["which tool"] },
    { "role": "payoff", "energy": 5, "music": "full", "line": "...", "shows": "...", "answers": ["which tool"] }
  ]
}
```

| Field | Meaning |
|---|---|
| `role`, `energy` (1 to 5), `music` (`silence`, `low`, `build`, `full`), `shows` | Needed in every beat |
| `line` | The script. Sets the length until there is a recording. |
| `says` | A short summary of the line, for tables |
| `start` or `seconds` | Real timing, once it is known |
| `asks`, `answers` | Questions raised and settled, by name |
