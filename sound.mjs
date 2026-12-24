// Music and sound effects worth knowing: what they suit, how loud to set them, and what you must do to use them.
//   node sound.mjs "calm tutorial"      music and effects that fit
//   node sound.mjs check                every entry is complete
// A catalogue only. It holds no audio, and the notes are in docs/SOUND.md.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { ROLES } from "./story.mjs";

const json = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8"));
const TAGS = json("references/tags.json");
export const { music, effects } = json("references/sound.json");
// how you may use a track, best first
const USE = { credit: "FREE WITH CREDIT", subscription: "NEEDS A SUBSCRIPTION", ask: "DO NOT USE WITHOUT PERMISSION" };
const FITS = { ...TAGS.category, ...TAGS.purpose };

const words = (s) => String(s).toLowerCase().match(/[a-z0-9]{3,}/g) ?? [];
export function find(query, items) {
  const text = ` ${words(query).join(" ")} `;
  // "funny" or "educational" becomes the tag it means
  const wanted = [FITS, TAGS.feel].flatMap((g) => Object.entries(g)).filter(([tag, also]) => [tag, ...also].some((a) => text.includes(` ${words(a).join(" ")} `))).map(([tag]) => tag);
  return items
    .map((i) => ({ ...i, score: 3 * [...(i.fits ?? []), ...(i.feel ?? [])].filter((t) => wanted.includes(t)).length + words(query).filter((w) => words(`${i.title ?? i.name} ${i.artist ?? ""} ${i.moment ?? ""} ${i.note ?? ""}`).includes(w)).length }))
    .filter((i) => i.score)
    .sort((a, b) => (a.use === "ask") - (b.use === "ask") || b.score - a.score || Object.keys(USE).indexOf(a.use) - Object.keys(USE).indexOf(b.use));
}

export function check() {
  const bad = [];
  for (const m of music) {
    const no = (why) => bad.push(`${m.title}: ${why}`);
    if (!m.title || !m.artist || !/^https:\/\//.test(m.url)) no("needs a title, artist and link");
    if (!USE[m.use] || !m.licence) no(`use must be ${Object.keys(USE).join(", ")}, with a licence`);
    if (m.use === "credit" && !m.credit) no("needs the credit line to paste");
    if (!m.fits?.length || m.fits.some((t) => !FITS[t])) no("fits must use category or purpose tags");
    if (m.feel?.some((t) => !TAGS.feel[t])) no("unknown feel tag");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(m.checked)) no("needs the date its licence was checked");
  }
  for (const e of effects) {
    if (!e.name || !e.moment || !e.avoid || !e.fits?.every((t) => FITS[t])) bad.push(`${e.name}: needs a moment, what to avoid, and known tags`);
    if (!(e.below_voice >= 6 && e.below_voice <= 40)) bad.push(`${e.name}: below_voice must be 6 to 40 dB`);
    if (!e.roles?.every((r) => ROLES.includes(r))) bad.push(`${e.name}: unknown role`);
  }
  return bad;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const q = process.argv.slice(2).join(" ");
  if (q === "check") {
    const bad = check();
    console.log([...bad, `${music.length} tracks, ${effects.length} effects, ${bad.length} problems`].join("\n"));
    process.exitCode = bad.length ? 1 : 0;
  } else if (!q) console.log('Use: node sound.mjs "calm tutorial" | check');
  else {
    console.log("MUSIC");
    for (const m of find(q, music).slice(0, 6)) console.log(`- ${m.title}, ${m.artist}: ${USE[m.use]} (${m.licence})\n    ${m.note}${m.bpm ? ` ${m.bpm} bpm.` : ""}${m.seen_in ? ` Credited in: ${m.seen_in.join(", ")}.` : ""}\n    ${m.url}${m.credit ? `\n    Credit: ${m.credit}` : ""}`);
    console.log("\nEFFECTS (dB below the voice)");
    for (const e of find(q, effects).slice(0, 6)) console.log(`- ${e.name}, ${e.below_voice} dB: ${e.moment} Avoid: ${e.avoid}\n    ${e.bundled ? "Included: \"" + e.bundled + "\"" : "CC0 search: " + e.find}`);
    console.log("\nLevels, and how to choose: docs/SOUND.md");
  }
}
