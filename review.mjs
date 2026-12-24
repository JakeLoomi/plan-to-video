// The quality gate: catches what makes a video feel cheap, before it is rendered.
//   node review.mjs [plan.json]
// Every rule is one entry in RULES. Learned something from a bad video? Add a rule and a test.
import { existsSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { reviewStory } from "./story.mjs";

const count = (t) => t.trim().split(/\s+/).length;
const label = (s, i) => `${s.id} at ${i.at}s "${i.text}"`;
const each = (plan, fn) => plan.scenes.flatMap((s) => (s.items ?? []).filter((i) => i.text).map((i) => fn(s, i)).filter(Boolean));
const onCamera = (plan) => (plan.format ?? "talking-head") === "talking-head";
// when an item stops being readable: it leaves, or the scene ends
const gone = (s, i) => Math.min(i.out ?? Infinity, s.end - 0.2);

export const RULES = {
  "too many words": (plan) => each(plan, (s, i) => count(i.text) > 6 && `${label(s, i)}: ${count(i.text)} words. Show the idea, let the voice say the sentence.`),
  "gone too soon": (plan) => each(plan, (s, i) => gone(s, i) - i.at < 0.3 + 0.2 * count(i.text) && `${label(s, i)}: on screen ${(gone(s, i) - i.at).toFixed(1)}s, too short to read.`),
  "blank screen": (plan) => (onCamera(plan) ? [] : plan.scenes.filter((s) => !s.layout && !s.broll?.file).map((s) => `${s.id}: nothing on screen for ${(s.end - s.start).toFixed(1)}s.`)),
  "dead time": (plan) => {
    if (onCamera(plan)) return []; // a person talking is allowed to just talk
    const beats = plan.scenes.flatMap((s) => [s.start, ...(s.items ?? []).flatMap((i) => [i.at, i.strike_at, i.out])]).filter((t) => t !== undefined).sort((a, b) => a - b);
    return [...beats, plan.duration].flatMap((t, n, all) => (n && t - all[n - 1] > 4 ? [`${all[n - 1]}s to ${t}s: nothing changes for ${(t - all[n - 1]).toFixed(1)}s.`] : []));
  },
  "same layout again": (plan) => plan.scenes.flatMap((s, n, all) => (n > 1 && s.layout && s.layout === all[n - 1].layout && s.layout === all[n - 2].layout ? [`${s.id}: third "${s.layout}" in a row.`] : [])),
  "restless camera": (plan) => {
    const jumps = plan.scenes.flatMap((s) => (s.camera ?? []).filter((m) => m.at > s.start && m.move !== "slide").map((m) => m.at));
    return jumps.filter((t, n) => n >= 2 && t - jumps[n - 2] < 10).map((t) => `${t}s: third cut or snap within 10s. Keep them for key moments.`);
  },
  "noisy effects": (plan) => {
    const n = plan.scenes.flatMap((s) => [s.transition, ...(s.items ?? []).map((i) => i.sound)]).filter(Boolean).length;
    return n > Math.max(2, plan.duration / 4) ? [`${n} effects in ${plan.duration}s. Keep them for key moments.`] : [];
  },
  "colour without meaning": (plan) => plan.scenes.filter((s) => s.layout !== "graph" && (s.items ?? []).length > 2 && s.items.every((i) => i.color)).map((s) => `${s.id}: everything is coloured, so nothing stands out.`),
  "unexplained figures": (plan) => plan.scenes.filter((s) => s.layout === "graph" && !s.note).map((s) => `${s.id}: say where the numbers come from in "note".`),
  "out of sync": (plan, words = []) =>
    each(plan, (s, i) => {
      const key = i.text.toLowerCase().match(/\d+|\p{L}{4,}/u)?.[0];
      const said = words.filter((w) => key && w.start >= s.start && w.start < s.end && (/\d/.test(key) ? w.word.match(/\d+/)?.[0] === key : w.word.toLowerCase().includes(key))).map((w) => w.start);
      const off = Math.min(...said.map((t) => Math.abs(t - i.at)));
      return said.length && off > 0.8 && `${label(s, i)}: appears ${off.toFixed(1)}s away from the word.`;
    }),
  "no story": (plan) => (plan.story || plan.duration <= 30 ? [] : ['Scenes without a story. Add "story" so script, picture, edit and music are planned together: docs/STORY.md.']),
  "story": (plan) => (plan.story ? reviewStory(plan).map((f) => `${f.rule}: ${f.what}`) : []),
  "no references": (plan) => (plan.references?.length ? [] : ['Built from nothing. Run: node refs.mjs brief "the look and format", then list the entries used in "references".']),
  "unknown reference": (plan) => (plan.references ?? []).filter((id) => !existsSync(new URL(`references/library/${id}.json`, import.meta.url))).map((id) => `${id} is not in the library.`),
};
export const review = (plan, words) => Object.entries(RULES).flatMap(([rule, fn]) => fn(plan, words).map((what) => ({ rule, what })));

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const plan = JSON.parse(readFileSync(process.argv[2] ?? "plan.json", "utf8"));
  const file = plan.transcript ?? "transcript.json";
  const found = review(plan, plan.source !== null && existsSync(file) ? JSON.parse(readFileSync(file, "utf8")).words : []);
  for (const f of found) console.log(`${f.rule}: ${f.what}`);
  console.log(found.length ? `${found.length} to fix, or to justify to the user` : "Passed. Now judge the frames with docs/QUALITY.md.");
  process.exitCode = found.length ? 1 : 0;
}
