// The whole video on one timeline: what is said, what is seen, how it is cut and what the music does.
//   node story.mjs story.json     a script being written; timing is estimated from the words
//   node story.mjs plan.json      a plan with a "story"; its cuts and movement are counted per beat
// The format and the thinking behind the rules are in docs/STORY.md.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const ROLES = ["hook", "promise", "context", "step", "proof", "turn", "payoff", "close"];
// how far the music sits below the voice, in dB. Starting points: docs/SOUND.md
export const LEVELS = { silence: null, low: 24, build: 20, full: 18 };
export const MUSIC = Object.keys(LEVELS);
const count = (t) => t.trim().split(/\s+/).filter(Boolean).length;
const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

// A beat starts at its own "start", or where the words before it run out.
export function timeline(input) {
  const story = input.story ?? input;
  let t = 0;
  const beats = story.beats.map((b) => {
    const start = b.start ?? t;
    t = start + (b.seconds ?? (count(b.line ?? "") / (story.wpm ?? 160)) * 60);
    return { ...b, start };
  });
  const end = input.duration ?? t;
  const marks = (input.scenes ?? []).flatMap((s) => [s.start, ...(s.items ?? []).flatMap((i) => [i.at, i.strike_at, i.out]), ...(s.camera ?? []).map((c) => c.at)]).filter((x) => x !== undefined);
  return beats.map((b, n) => {
    const stop = beats[n + 1]?.start ?? end;
    const changes = new Set(marks.filter((m) => m >= b.start && m < stop)).size;
    return { ...b, end: stop, changes: input.scenes ? +((changes / (stop - b.start)) * 60).toFixed(0) : null };
  });
}

const at = (b) => `${b.role} at ${clock(b.start)}`;
// A rule gets (beats, story, seconds) and returns what is wrong.
export const RULES = {
  "beat is incomplete": (beats) =>
    beats.flatMap((b) => [
      !ROLES.includes(b.role) && `${at(b)}: role must be one of ${ROLES.join(", ")}.`,
      !MUSIC.includes(b.music) && `${at(b)}: music must be one of ${MUSIC.join(", ")}.`,
      !(b.energy >= 1 && b.energy <= 5) && `${at(b)}: energy must be 1 to 5.`,
      !(b.end > b.start) && `${at(b)}: has no length. Give it a line, seconds or start.`,
    ]),
  "nothing to see": (beats) => beats.map((b) => !b.shows?.trim() && `${at(b)}: say what is on screen. If nothing fits, the idea may not be concrete yet.`),
  "no promise": (beats, story) => [!story.promise?.trim() && 'Write in "promise" the one thing the viewer will get. Everything else serves it.'],
  "slow start": (beats, _, total) => {
    const p = beats.find((b) => b.role === "promise" || b.role === "hook" && b.promises);
    return [beats[0].role !== "hook" && "Open with the hook.", !p ? 'Nobody says what the viewer will get. Add a promise, or set "promises": true on a hook that does it.' : p.start > Math.min(45, total * 0.15) && `The promise comes at ${clock(p.start)}. Say it sooner.`];
  },
  "no payoff": (beats) => [!beats.some((b) => b.role === "payoff") && "The promise is never delivered. Add a payoff."],
  "no turn": (beats, _, total) => [total > 60 && !beats.some((b) => b.role === "turn") && "Nothing changes direction. Find the moment the viewer's expectation breaks."],
  "long section": (beats) => beats.map((b) => b.end - b.start > 150 && `${at(b)}: runs ${Math.round(b.end - b.start)}s. Split it, or change something in the middle.`),
  "flat energy": (beats) => beats.map((b, n) => n > 1 && b.energy === beats[n - 1].energy && b.energy === beats[n - 2].energy && `${at(b)}: third beat in a row at energy ${b.energy}.`),
  "open loop": (beats) => {
    const closed = beats.flatMap((b, n) => (b.answers ?? []).map((q) => [q, n]));
    return [
      ...beats.flatMap((b, n) => (b.asks ?? []).map((q) => !closed.some(([c, m]) => c === q && m >= n) && `"${q}" is raised at ${clock(b.start)} and never answered.`)),
      ...closed.map(([q, n]) => !beats.slice(0, n + 1).some((b) => b.asks?.includes(q)) && `"${q}" is answered at ${clock(beats[n].start)} but never raised.`),
    ];
  },
  "music ignores the story": (beats) => {
    if (new Set(beats.map((b) => b.music)).size < 2 && beats.length > 2) return ["The music never changes, so it says nothing."];
    return beats.map((b, n) => n && b.role === "turn" && b.music === beats[n - 1].music && `${at(b)}: the story turns and the music does not.`);
  },
  "cut against the story": (beats) => {
    const cut = beats.filter((b) => b.changes !== null && b.role !== "turn") // a turn is meant to hold still
      .sort((a, b) => a.energy - b.energy);
    const low = cut[0], high = cut.at(-1);
    return [cut.length > 2 && high.energy - low.energy >= 2 && high.changes < low.changes && `${at(high)} should be the liveliest but has ${high.changes} changes a minute; the calm ${at(low)} has ${low.changes}.`];
  },
};
export function reviewStory(input) {
  const beats = timeline(input), total = beats.at(-1).end;
  return Object.entries(RULES).flatMap(([rule, fn]) => fn(beats, input.story ?? input, total).filter(Boolean).map((what) => ({ rule, what })));
}

// Where the music should change, for whoever adds it.
export const cues = (beats) => beats.filter((b, n) => !n || b.music !== beats[n - 1].music).map((b) => ({ at: b.start, music: b.music, why: b.role }));

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const input = JSON.parse(readFileSync(process.argv[2] ?? "story.json", "utf8"));
  if (!(input.story ?? input).beats?.length) throw new Error('needs "beats": see docs/STORY.md');
  const beats = timeline(input), found = reviewStory(input);
  console.log(`Promise: ${(input.story ?? input).promise ?? "-"}\nLength: ${clock(beats.at(-1).end)}\n\n| Time | Beat | Energy | Says | Shows | Changes/min | Music |\n|---|---|---|---|---|---|---|`);
  const cell = (t) => (t ?? "").replaceAll("|", "/").replace(/\s+/g, " ");
  for (const b of beats) console.log(`| ${clock(b.start)} | ${b.role} | ${"#".repeat(b.energy)} | ${cell(b.says ?? b.line)} | ${cell(b.shows)} | ${b.changes ?? "-"} | ${b.music} |`);
  console.log(`\nMusic cues: ${cues(beats).map((c) => `${clock(c.at)} ${c.music}${LEVELS[c.music] ? ` -${LEVELS[c.music]} dB` : ""} (${c.why})`).join(", ")}\n`);
  for (const f of found) console.log(`${f.rule}: ${f.what}`);
  console.log(found.length ? `${found.length} to fix, or to justify to the user` : "The structure holds. Now read it aloud.");
  process.exitCode = found.length ? 1 : 0;
}
