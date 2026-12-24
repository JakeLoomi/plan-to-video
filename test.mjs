// npm test: styles are valid, examples build a valid plan, and the library is complete and findable.
import assert from "node:assert";
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { captionLines, useStyle } from "./templates.mjs";

const node = (...a) => execFileSync(process.execPath, a, { encoding: "utf8" });
const json = (f) => JSON.parse(readFileSync(f, "utf8"));

const styles = readdirSync("styles").map((f) => json(`styles/${f}`));
for (const s of styles) {
  useStyle(s);
  assert(s.description && s.rules?.length, "a style needs a description and rules");
}
assert.throws(() => useStyle({ ...styles[0], colors: { ...styles[0].colors, ink: styles[0].colors.card } }), /hard to read/);

for (const f of readdirSync("examples").filter((f) => f.endsWith(".json"))) node("build.mjs", `examples/${f}`, "--check");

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
console.log("all good");
