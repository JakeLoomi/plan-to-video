// The reference library: tagged notes on videos worth learning from.
//   node refs.mjs search "fast dark product launch" [--category product-demo] [--top 5] [--json]
//   node refs.mjs brief "fast dark product launch" [--category product-demo]   what the best matches do, in one page
//   node refs.mjs add video.mp4 --title "..." --creator "..." --category talking-head [--url https://...] [--transcript t.json]
//   node refs.mjs check      every entry is complete and uses known tags
//   node refs.mjs tags       every tag, by group
import assert from "node:assert";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { parseArgs } from "node:util";
import { ROLES } from "./story.mjs";

const LIB = new URL("references/library/", import.meta.url);
const TAGS = JSON.parse(readFileSync(new URL("references/tags.json", import.meta.url), "utf8"));
const GROUPS = Object.keys(TAGS).filter((g) => g !== "category");
const NOTES = ["summary", "hook", "pacing", "visuals", "text", "sound", "script"];
const { positionals: [cmd, arg], values: opt } = parseArgs({
  allowPositionals: true,
  options: { category: { type: "string" }, top: { type: "string", default: "5" }, json: { type: "boolean" }, title: { type: "string" }, creator: { type: "string" }, url: { type: "string" }, transcript: { type: "string" } },
});

const load = () =>
  readdirSync(LIB, { recursive: true }).filter((f) => f.endsWith(".json")).sort().map((f) => {
    const id = f.replaceAll("\\", "/").replace(/\.json$/, "");
    try {
      return { id, ...JSON.parse(readFileSync(new URL(f.replaceAll("\\", "/"), LIB), "utf8")) };
    } catch (e) {
      throw new Error(`${id}: ${e.message}`);
    }
  });

// --- search: tags count most, then title and summary, then the rest; rare words count more than common ones ---
// ponytail: plain word matching. It suits hundreds of entries, and Claude can rephrase a query that misses.
// Move to embeddings if the library reaches thousands.
const norm = (s) => String(s).toLowerCase().replace(/colou?r/g, "colour").replace(/[^a-z0-9:]+/g, " ").trim();
const stem = (w) => w.replace(/(?<=\w{4})(ing|ed|es|s)$/, "");
const words = (s) => norm(s).split(" ").filter((w) => w.length > 1).map(stem);
const STOP = new Set(words("the and with for that this like video videos style make want some a an of in to on is it my me very really"));

function search(query, entries) {
  // turn "fast paced" or "educational" into the tag it means
  const text = ` ${words(query).join(" ")} `;
  const wanted = new Set();
  for (const group of Object.values(TAGS)) for (const [tag, aliases] of Object.entries(group)) if ([tag, ...aliases].some((a) => text.includes(` ${words(a).join(" ")} `))) wanted.add(tag);
  const terms = [...new Set(words(query))].filter((w) => !STOP.has(w));
  const docs = entries.map((e) => ({ e, tags: [e.category, ...Object.values(e.tags).flat()], head: new Set(words([e.title, e.creator, e.notes.summary].join(" "))), body: new Set(words([...Object.values(e.notes), ...e.borrow, ...e.avoid].join(" "))) }));
  const rarity = (has) => Math.log(1 + docs.length / (1 + docs.filter(has).length));
  return docs
    .map((d) => {
      const hits = [...wanted].filter((t) => d.tags.includes(t));
      let score = hits.reduce((n, t) => n + 4 * rarity((x) => x.tags.includes(t)), 0);
      for (const w of terms) score += (d.head.has(w) ? 2 : d.body.has(w) ? 1 : 0) * rarity((x) => x.head.has(w) || x.body.has(w));
      return { ...d.e, score: +score.toFixed(2), matched: hits };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score);
}

// --- check ---
function check(entries) {
  const urls = new Map(), problems = [];
  for (const e of entries) {
    const bad = (m) => problems.push(`${e.id}: ${m}`);
    if (!TAGS.category[e.category]) bad(`unknown category "${e.category}"`);
    if (e.id.split("/")[0] !== e.category) bad(`belongs in the folder ${e.category}/`);
    if (!e.title || !e.creator) bad("needs a title and creator");
    if (e.url !== null && !/^https:\/\/\S+$/.test(e.url ?? "")) bad("url must start with https://, or be null if unknown");
    if (e.url && urls.has(e.url)) bad(`same video as ${urls.get(e.url)}`);
    urls.set(e.url, e.id);
    for (const g of Object.keys(e.tags ?? {})) if (!GROUPS.includes(g)) bad(`unknown tag group "${g}"`);
    for (const g of GROUPS) {
      const list = e.tags?.[g];
      if (!Array.isArray(list) || !list.length) bad(`needs at least one "${g}" tag`);
      else if (list.join() !== "not-studied") for (const t of list) if (!TAGS[g][t]) bad(`unknown ${g} tag "${t}"`);
    }
    if (!(e.measured?.seconds > 0)) bad("measured.seconds is missing");
    for (const n of NOTES) {
      const v = e.notes?.[n];
      if (typeof v !== "string" || v.length < 15) bad(`notes.${n} is missing or too short`);
      else if (v.length > 600) bad(`notes.${n} is over 600 characters: summarise, do not transcribe`);
    }
    // optional: how it did against its own channel, and its shape as [percent, role, what happens]
    if (e.reach && !(e.reach.views > 0 && e.reach.usual > 0 && /^\d{4}-\d{2}-\d{2}$/.test(e.reach.checked))) bad("reach needs views, usual and the date checked");
    if (e.shape && !(Array.isArray(e.shape) && e.shape.every(([p, role, what], n) => p >= (e.shape[n - 1]?.[0] ?? 0) && p <= 100 && ROLES.includes(role) && what?.length <= 120))) bad("shape must be [percent, role, short note] in order");
    for (const k of ["borrow", "avoid"]) if (!Array.isArray(e[k]) || !e[k].length) bad(`"${k}" needs at least one point`);
    if (/TODO/.test(JSON.stringify(e))) bad("still has TODO in it");
  }
  return problems;
}

// --- add: measure what can be measured, leave the judgement to be written ---
function add(video) {
  assert(existsSync(video), `not found: ${video}`);
  assert(opt.title && opt.creator && TAGS.category[opt.category], `needs --title, --creator and --category (${Object.keys(TAGS.category).join(", ")})`);
  assert(!opt.url || /^https:\/\/\S+$/.test(opt.url), "--url must start with https://");
  const slug = `${opt.creator} ${opt.title}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 70).replace(/^-|-$/g, "");
  const file = new URL(`${opt.category}/${slug}.json`, LIB);
  assert(!existsSync(file), `already in the library: ${opt.category}/${slug}`);
  const run = (exe, a, o = {}) => spawnSync(exe, a, { maxBuffer: 1 << 28, ...o });
  const probe = JSON.parse(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration:stream=codec_type,width,height", "-of", "json", video], { encoding: "utf8" }));
  const v = probe.streams.find((s) => s.codec_type === "video"), seconds = +(+probe.format.duration).toFixed(1);
  assert(v, "no picture in that file");
  // scene score at 5 frames a second: consistent between videos, but it misses soft transitions
  const log = run("ffmpeg", ["-hide_banner", "-nostats", "-i", video, "-an", "-vf", "fps=5,scale=320:-2,select='gt(scene,0.2)',showinfo", "-f", "null", "-"], { encoding: "utf8" }).stderr;
  const cuts = [...log.matchAll(/pts_time:([\d.]+)/g)].length;
  const audio = probe.streams.some((s) => s.codec_type === "audio");
  const loud = audio ? run("ffmpeg", ["-hide_banner", "-nostats", "-i", video, "-vn", "-af", "ebur128", "-f", "null", "-"], { encoding: "utf8" }).stderr : "";
  const px = run("ffmpeg", ["-v", "error", "-i", video, "-vf", `fps=${Math.min(2, 120 / seconds)},scale=160:-2,palettegen=max_colors=6:reserve_transparent=0`, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]).stdout;
  const palette = [...new Set([0, 1, 2, 3, 4, 5].map((k) => `#${px.subarray(k * 3, k * 3 + 3).toString("hex").toUpperCase()}`))];
  const cutsPerMin = +((cuts / seconds) * 60).toFixed(1);
  const speech = opt.transcript ? JSON.parse(readFileSync(opt.transcript, "utf8")).words.length : null;
  const measured = { seconds, width: v.width, height: v.height, changes_per_min: cutsPerMin, words_per_min: speech ? Math.round((speech / seconds) * 60) : null, loudness_lufs: parseFloat(loud.slice(loud.lastIndexOf("Summary")).match(/I:\s+(-?[\d.]+)/)?.[1]) || null, palette };
  const todo = (g) => (TAGS[g] ? ["TODO"] : []);
  const tags = Object.fromEntries(GROUPS.map((g) => [g, todo(g)]));
  tags.length = [seconds <= 90 ? "short-form" : seconds <= 480 ? "mid-form" : "long-form"];
  tags.orientation = [v.width > v.height ? "horizontal" : v.width < v.height ? "vertical" : "square"];
  if (!audio) tags.sound = ["silent"];
  mkdirSync(new URL("./", file), { recursive: true });
  writeFileSync(file, JSON.stringify({ title: opt.title, creator: opt.creator, url: opt.url ?? null, category: opt.category, tags, measured, notes: Object.fromEntries(NOTES.map((n) => [n, "TODO"])), borrow: ["TODO"], avoid: ["TODO"] }, null, 2) + "\n");
  console.log(`Measured ${basename(video)}. Now watch it and replace every TODO in references/library/${opt.category}/${slug}.json, then run: node refs.mjs check`);
}

if (cmd === "search") {
  const found = search(arg ?? "", load().filter((e) => !opt.category || e.category === opt.category)).slice(0, +opt.top);
  if (opt.json) console.log(JSON.stringify(found, null, 2));
  else if (!found.length) console.log("Nothing matched. Try other words, or see the choices with: node refs.mjs tags");
  else for (const r of found) console.log(`${r.score.toFixed(1).padStart(5)}  ${r.id}\n       ${r.title} (${r.creator})${r.url ? ` ${r.url}` : ""}\n       matched: ${r.matched.join(", ") || "words in the notes"}\n       ${r.notes.summary}\n`);
} else if (cmd === "brief") {
  const found = search(arg ?? "", load().filter((e) => !opt.category || e.category === opt.category)).slice(0, +opt.top);
  // keep only entries that are close to the best match, so a weak one does not water it down
  const best = found.filter((r) => r.score >= found[0].score * 0.4);
  if (!best.length) console.log("Nothing matched. Try other words, or see the choices with: node refs.mjs tags");
  else {
    const range = (k) => {
      const v = best.map((r) => r.measured[k]).filter((x) => x != null).sort((a, b) => a - b);
      return v.length ? (v[0] === v.at(-1) ? `${v[0]}` : `${v[0]} to ${v.at(-1)}`) : "not measured";
    };
    console.log(`From ${best.length} of ${load().length} references. Use as "references": ${JSON.stringify(best.map((r) => r.id))}\n`);
    console.log(`Visual changes a minute: ${range("changes_per_min")}   Words a minute: ${range("words_per_min")}\n`);
    const shaped = best.filter((r) => r.shape);
    if (shaped.length) console.log(`SHAPE\n${shaped.map((r) => `- ${r.title}${r.reach ? ` (${(r.reach.views / r.reach.usual).toFixed(1)}x its channel's usual views)` : ""}: ${r.shape.map(([p, role, what]) => `${p}% ${role}, ${what}`).join("; ")}`).join("\n")}\n`);
    for (const n of ["hook", "pacing", "visuals", "text", "sound", "script"]) {
      const known = best.map((r) => r.notes[n]).filter((t) => !/^not studied/i.test(t));
      console.log(`${n.toUpperCase()}\n${known.map((t) => `- ${t}`).join("\n") || "- Not studied in these. Use docs/STORY.md."}\n`);
    }
    for (const k of ["borrow", "avoid"]) console.log(`${k.toUpperCase()}\n${[...new Set(best.flatMap((r) => r[k]))].map((x) => `- ${x}`).join("\n")}\n`);
  }
} else if (cmd === "add") add(arg ?? "");
else if (cmd === "check") {
  const entries = load(), problems = check(entries);
  for (const p of problems) console.error(p);
  for (const e of entries) if (!e.url) console.log(`note: ${e.id} has no link yet`);
  console.log(`${entries.length} references, ${problems.length} problems`);
  process.exitCode = problems.length ? 1 : 0;
} else if (cmd === "tags") for (const [g, t] of Object.entries(TAGS)) console.log(`${g}: ${Object.keys(t).join(", ")}`);
else console.log("Use: node refs.mjs search | brief | add | check | tags");
