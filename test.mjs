// npm test: styles are valid, examples build a valid plan, and the library is complete and findable.
import assert from "node:assert";
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { review, RULES } from "./review.mjs";
import { check as checkSound, effects, find, music } from "./sound.mjs";
import { outliers } from "./outliers.mjs";
import { cues, reviewStory, RULES as STORY, timeline } from "./story.mjs";
import { captionLines, useStyle } from "./templates.mjs";

const node = (...a) => execFileSync(process.execPath, a, { encoding: "utf8" });
const json = (f) => JSON.parse(readFileSync(f, "utf8"));

const styles = readdirSync("styles").map((f) => json(`styles/${f}`));
for (const s of styles) {
  useStyle(s);
  assert(s.description && s.rules?.length, "a style needs a description and rules");
}
assert.throws(() => useStyle({ ...styles[0], colors: { ...styles[0].colors, ink: styles[0].colors.card } }), /hard to read/);

for (const f of readdirSync("examples").filter((f) => f.endsWith(".json"))) {
  node("build.mjs", `examples/${f}`, "--check");
  assert.deepEqual(review(json(`examples/${f}`)), [], `${f} must pass the quality gate`);
}

// story: a sound one passes, a bad one trips every rule
const good = json("examples/script/story.json");
assert.deepEqual(reviewStory(good), []);
assert.equal(cues(timeline(good))[0].at, 0);
const beat = (role, more) => ({ role, energy: 3, music: "low", shows: "x", seconds: 40, ...more });
const dull = [beat("context", { asks: ["why"], shows: "" }), beat("step", { seconds: 200 }), beat("step"), beat("nope", { answers: ["who"] })];
const wrong = { duration: 30, scenes: [{ start: 0, items: [{ at: 1 }, { at: 2 }] }], story: { beats: [beat("hook", { start: 0, energy: 1 }), beat("step", { start: 10 }), beat("payoff", { start: 20, energy: 5 })] } };
const broken = new Set([...reviewStory({ beats: dull }), ...reviewStory(wrong)].map((f) => f.rule));
assert.deepEqual(Object.keys(STORY).filter((rule) => !broken.has(rule)), []);

// one deliberately bad video must trip every rule
const word = (at, text, more) => ({ at, text, ...more });
const slop = {
  duration: 40, story: { beats: [beat("step")] }, references: ["nope/nothing"], format: "faceless",
  scenes: [
    { id: "a", start: 0, end: 2, layout: "bullets", items: [word(0, "this is a whole sentence nobody will read", { sound: "click", color: "good" }), word(1.7, "Gone", { sound: "click", color: "good" }), word(1, "Banana", { sound: "click", color: "good" })] },
    { id: "b", start: 2, end: 4, layout: "bullets", items: [word(2, "x")], camera: [2.2, 2.6, 3].map((at) => ({ at, zoom: 1, move: "cut" })) },
    { id: "c", start: 4, end: 6, layout: "bullets", items: [word(4, "x")] },
    { id: "d", start: 6, end: 30, layout: "graph", items: [word(6, "x", { value: 1 })] },
    { id: "e", start: 30, end: 40, layout: null, items: Array.from({ length: 9 }, () => ({ at: 30, sound: "click" })) },
  ],
};
const tripped = new Set([...review(slop, [{ word: "banana", start: 0.1 }]), ...review({ ...slop, references: [], story: undefined })].map((f) => f.rule));
assert.deepEqual(Object.keys(RULES).filter((rule) => !tripped.has(rule)), []);

// sound: complete, free tracks come before ones that need permission, and nothing is lost to a plain word
assert.deepEqual(checkSound(), []);
assert.equal(find("funny vlog", music)[0].use, "credit");
assert(find("documentary", effects).length > 3);

// outliers are judged against their neighbours, so steady growth is not a hit
const views = Array.from({ length: 40 }, (_, n) => ({ views: 1000 * (40 - n) }));
assert(outliers(views).every((v) => v.times < 3));
views[20] = { views: 200000, hit: true };
assert(outliers(views)[0].hit);

// captions: break at sentences, long pauses, scene changes and long lines; hidden where the view says so
const say = (text, gap = 0.3) => text.split(" ").map((word, n) => ({ word, start: n * gap, end: n * gap + 0.2 }));
const text = (l) => l.words.map((w) => w.word).join(" ");
assert.deepEqual(captionLines(say("One two. Three four"), () => "full").map(text), ["One two.", "Three four"]);
assert.deepEqual(captionLines(say("a b c d"), (t) => (t < 0.5 ? "webcam" : null)).map(text), ["a b"]);
assert(captionLines(say("many words that go on and on until the line has to break somewhere"), () => "full").every((l) => text(l).length <= 40));

node("refs.mjs", "check");
const top = (q) => JSON.parse(node("refs.mjs", "search", q, "--json"))[0]?.id ?? "";
assert.match(top("sleek app launch on black"), /^product-demo\//);
assert.match(top("educational talking head about AI, dark"), /jeff-su/);
assert.match(top("warm fast paced business lesson"), /ali-abdaal/);
assert.equal(top("zzzz"), "");
assert.match(node("refs.mjs", "brief", "sleek app launch on black"), /BORROW\n- Push in/);
console.log("all good");
