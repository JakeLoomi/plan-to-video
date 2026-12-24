// plan.json -> HyperFrames project in video/ :  node build.mjs [plan.json] [--check]
// --check validates the plan and stops.
import assert from "node:assert";
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, extname } from "node:path";
import { captionLines, captions, COLORS, icons, layouts, LEVELS, mix, scene, SLOTS, useStyle } from "./templates.mjs";

const args = process.argv.slice(2).filter((a) => a !== "--check");
const plan = {
  format: "talking-head", style: "calm-dark", output: "output.mp4", captions: "off", transcript: "transcript.json", fps: 30, voice_lufs: -14,
  sounds: JSON.parse(readFileSync(new URL("sounds.json", import.meta.url), "utf8")),
  ...JSON.parse(readFileSync(args[0] ?? "plan.json", "utf8")),
};
const camera = plan.format === "talking-head"; // the other formats have no speaker on screen
if (camera) plan.source ??= "clip.mp4";
const styleFile = /[\\/.]/.test(plan.style) ? plan.style : new URL(`styles/${plan.style}.json`, import.meta.url);
assert(existsSync(styleFile), `no style called ${plan.style}`);
const style = useStyle(JSON.parse(readFileSync(styleFile, "utf8")));
const colors = style.colors;
plan.animation ??= style.animation;
const W = 1920, H = 1080; // the layouts are drawn for this size
const ff = (...a) => execFileSync("ffmpeg", ["-v", "error", "-y", ...a], { stdio: "inherit" });

// --- validate ---
assert(["talking-head", "faceless", "demo"].includes(plan.format), `unknown format ${plan.format}`);
assert(["off", "webcam", "always"].includes(plan.captions), "captions must be off, webcam or always");
assert(plan.captions !== "webcam" || camera, `${plan.format} videos have no webcam: set captions to always or off`);
assert(LEVELS[plan.animation], `animation must be one of ${Object.keys(LEVELS)}`);
let clock = 0;
for (const s of plan.scenes) {
  assert(/^[a-z][a-z0-9-]*$/.test(s.id) && !["main", "captions"].includes(s.id), `bad scene id: ${s.id}`);
  assert.equal(s.start, clock, `${s.id}: gap or overlap at ${clock}`);
  s.mode ??= camera ? "pip" : "full";
  assert(camera || s.mode === "full", `${s.id}: ${plan.format} videos have no speaker, so every scene is "full"`);
  assert(["webcam", "pip", "full"].includes(s.mode), `${s.id}: bad mode`);
  assert(!s.layout || layouts[s.layout], `${s.id}: unknown layout ${s.layout}`);
  assert(!s.layout || s.items?.length, `${s.id}: layout without items`);
  s.items ??= [];
  for (const i of s.items) {
    const name = `${s.id}: "${i.text ?? i.kind ?? i.file ?? i.need ?? "item"}"`;
    for (const p of [i.tap, i.to]) assert(!p || (p.length === 2 && p.every((v) => v >= 0 && v <= 1)), `${name}: points on a screen go from 0 to 1`);
    assert(!i.zoom || (i.zoom >= 0.5 && i.zoom <= 5), `${name}: zoom goes from 0.5 to 5`);
    assert(!i.sound || plan.sounds[i.sound], `${name}: unknown sound ${i.sound}`);
    assert(i.at >= s.start && i.at < s.end, `${name} is outside the scene`);
    for (const k of ["strike_at", "full_at", "out"]) assert(i[k] === undefined || (i[k] > i.at && i[k] <= s.end), `${name}: bad ${k}`);
    assert(!i.icon || icons.includes(i.icon), `${name}: unknown icon ${i.icon}`);
    assert(!i.color || COLORS.includes(i.color), `${name}: unknown color ${i.color}`);
    assert(s.layout !== "float" || i.kind === "clutter" || SLOTS[i.slot], `${name}: unknown slot ${i.slot}`);
  }
  clock = s.end;
}
assert.equal(clock, plan.duration, "last scene must end at duration");
assert.equal(new Set(plan.scenes.map((s) => s.id)).size, plan.scenes.length, "duplicate scene id");
const allSounds = Object.values(plan.sounds).flat();
for (const s of allSounds) assert(s.license.startsWith("CC0") && s.source && existsSync(s.file), `sound not CC0, sourced and present: ${s.file}`);

// --- b-roll: missing footage falls back, and an unchanged webcam view gets no whoosh ---
let prev = null;
for (const s of plan.scenes) {
  const b = s.broll;
  if (b?.file) assert(existsSync(b.file), `b-roll not found: ${b.file}`);
  if (b && !b.file) {
    console.log(`MISSING B-ROLL ${b.start}-${b.end}s ${b.required ? "(needed)" : "(optional)"}: ${b.need}`);
    if (s.fallback_mode) s.mode = s.fallback_mode;
  }
  for (const i of s.items) {
    if (s.layout === "device" && i.need && !i.file) console.log(`MISSING SCREEN ${i.at}s: ${i.need}`);
    for (const f of [i.file, i.logo]) if (f) assert(existsSync(f), `file not found: ${f}`);
  }
  if (prev?.mode === "webcam" && s.mode === "webcam") s.transition = null;
  prev = s;
}

// --- captions: a scene's own "captions": true or false beats the setting for the whole video ---
const sceneAt = (t) => plan.scenes.find((s) => t >= s.start && t < s.end);
const captionView = (t) => {
  const s = sceneAt(t);
  if (!s || !(s.captions ?? (plan.captions === "always" || (plan.captions === "webcam" && s.mode === "webcam")))) return null;
  if (s.broll?.file && t >= s.broll.start && t < s.broll.end) return camera ? "pip footage" : "full footage";
  return s.mode === "webcam" ? "webcam footage" : s.mode;
};
let lines = [];
if (plan.captions !== "off" || plan.scenes.some((s) => s.captions)) {
  assert(existsSync(plan.transcript), `captions need ${plan.transcript}: run transcribe.py on the recording first`);
  const { words } = JSON.parse(readFileSync(plan.transcript, "utf8"));
  lines = captionLines(words.filter((w) => w.word && w.start < plan.duration), captionView);
}

if (process.argv.includes("--check")) {
  console.log(`Plan is valid: ${plan.scenes.length} scenes, ${plan.duration}s`);
  process.exit();
}

// --- media ---
assert(!plan.source || existsSync(plan.source), `recording not found: ${plan.source}`);
for (const d of ["video/assets", "video/compositions"]) mkdirSync(d, { recursive: true });
rmSync("video/compositions", { recursive: true });
mkdirSync("video/compositions");
// Prepared media is kept between builds, and thrown away when the source video or frame rate changes.
const src = plan.source && statSync(plan.source);
const stamp = [plan.format, plan.source, src?.size, src?.mtimeMs, plan.fps, plan.voice_lufs, JSON.stringify(style.room)].join("|");
const stampFile = "video/assets/source.txt";
if (!existsSync(stampFile) || readFileSync(stampFile, "utf8") !== stamp) {
  rmSync("video/assets", { recursive: true });
  mkdirSync("video/assets");
  writeFileSync(stampFile, stamp);
}
// Write to a temporary name first, so an interrupted build never leaves half a file behind.
const make = (out, fn) => {
  if (existsSync(out)) return;
  const tmp = out.replace(/(\.\w+)$/, ".part$1");
  fn(tmp);
  renameSync(tmp, out);
};
const x264 = ["-c:v", "libx264", "-g", String(plan.fps), "-pix_fmt", "yuv420p"];
const steady = `fps=${plan.fps}:start_time=0`; // phones and OBS often record a variable frame rate
if (camera) make("video/assets/clip.mp4", (out) => ff("-i", plan.source, "-an", "-vf", `${steady},scale='min(iw,2880)':-2`, ...x264, "-crf", "14", out));
if (plan.source) make("video/assets/voice.wav", (out) => {
  // Bring any recording to the same starting level, compress gently, then set the final loudness.
  const log = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", plan.source, "-vn", "-af", "ebur128", "-f", "null", "-"], { encoding: "utf8" }).stderr;
  const lufs = parseFloat(log.slice(log.lastIndexOf("Summary")).match(/I:\s+(-?[\d.]+)/)?.[1]);
  assert(Number.isFinite(lufs) && lufs > -69, `no usable audio in ${plan.source}`);
  const pre = `aresample=48000:async=1:first_pts=0,highpass=f=70,volume=${(-20 - lufs).toFixed(1)}dB,acompressor=threshold=-22dB:ratio=3:attack=8:release=150:makeup=2`;
  ff("-i", plan.source, "-vn", "-af", `${pre},loudnorm=I=${plan.voice_lufs}:TP=-1.5:LRA=7`, "-ar", "48000", out);
});
// Slightly softened, darkened copy of the footage: the far layer when something sits behind the speaker.
if (camera) make("video/assets/plate.mp4", (out) => ff("-i", "video/assets/clip.mp4", "-an", "-vf", `scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},gblur=sigma=${style.room.blur},eq=brightness=${-style.room.darken}`, ...x264, "-crf", "18", out));
if (camera) make("video/assets/matte.webm", (out) => {
  console.log("Cutting the speaker out locally (slow: a few frames a second)...");
  execFileSync("npx", ["hyperframes", "remove-background", "video/assets/clip.mp4", "-o", out, "--quality", "best"], { stdio: "inherit", shell: true });
});
// Pull the matte in by two pixels and soften it, which removes the light fringe around the speaker.
if (camera) make("video/assets/cutout.webm", (out) => ff("-c:v", "libvpx-vp9", "-i", "video/assets/matte.webm", "-filter_complex", "[0:v]split[c][m];[m]alphaextract,erosion,erosion,gblur=sigma=1.2[a];[c][a]alphamerge", "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-auto-alt-ref", "0", "-crf", "14", "-b:v", "0", "-g", String(plan.fps), "-row-mt", "1", "-cpu-used", "4", out));
// Average level of each effect in dB. The voice averages about -15, so these are felt more than heard.
const LEVEL = { click: -41, swoosh: -43, ...style.sfx_levels, ...plan.sfx_levels };
const takes = {};
for (const [kind, list] of Object.entries(plan.sounds)) {
  assert(kind in LEVEL, `no level set for sound "${kind}"`);
  takes[kind] = list.map((s, n) => {
    const out = `video/assets/${kind}-${n + 1}.wav`;
    // soften the top end so nothing sounds sharp
    const chain = `atrim=start=${s.trim ?? 0},asetpts=PTS-STARTPTS,highpass=f=120,lowpass=f=4500`;
    const log = spawnSync("ffmpeg", ["-hide_banner", "-i", s.file, "-af", `${chain},atrim=end=${kind === "click" ? 0.1 : 0.6},volumedetect`, "-f", "null", "-"], { encoding: "utf8" }).stderr;
    const mean = parseFloat(log.match(/mean_volume: (-?[\d.]+)/)?.[1]);
    assert(Number.isFinite(mean), `could not measure ${s.file}`);
    ff("-i", s.file, "-af", `${chain},volume=${(LEVEL[kind] - mean).toFixed(2)}dB`, "-ar", "48000", out);
    const dur = +execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out], { encoding: "utf8" });
    return { src: `assets/${basename(out)}`, dur };
  });
}

// --- sound cues (alternating takes) ---
const count = {};
const cues = plan.scenes
  .flatMap((s) => [...(s.transition ? [{ kind: s.transition, at: s.start }] : []), ...s.items.filter((i) => i.sound).map((i) => ({ kind: i.sound, at: i.at + 1 / plan.fps }))])
  .map((c, n) => {
    assert(takes[c.kind], `no sound called ${c.kind}`);
    count[c.kind] = (count[c.kind] ?? -1) + 1;
    return { ...c, id: `sfx-${n + 1}`, ...takes[c.kind][count[c.kind] % takes[c.kind].length] };
  });
const audio = cues.map((c, n) => `<audio id="${c.id}" class="clip" src="${c.src}" data-start="${c.at.toFixed(3)}" data-duration="${Math.min(c.dur, plan.duration - c.at).toFixed(3)}" data-track-index="${5 + (n % 2)}" data-volume="1"></audio>`);

// --- camera: the footage and the cutout move together ---
const crop = { l: 330, r: 330, t: 230, b: 0, ...plan.pip_crop }; // source pixels outside the small frame
// Your face's x and the y that zooms hold still. 1080 pins the bottom edge, so a low framing never loses your chin.
const [faceX, holdY] = plan.face ?? [960, 1080];
const scale = 0.4, margin = 64;
const pip = { x: W - margin - (W - crop.r) * scale, y: H - margin - (H - crop.b) * scale, w: (W - crop.l - crop.r) * scale, h: (H - crop.t - crop.b) * scale };
const OPEN = "inset(0px 0px 0px 0px round 0px 0px 0px 0px)";
// Where your face lands on screen. Travel is limited by the footage: zoom in, or record wider, to go further.
const TARGET = { left: 640, center: W / 2, right: 1280 };
const view = ({ mode, zoom = 1, side = "center" }) => {
  if (mode === "webcam") {
    const x = Math.min(0, Math.max(W * (1 - zoom), TARGET[side] - faceX * zoom));
    const pos = { x: +x.toFixed(2), y: +((1 - zoom) * holdY).toFixed(2), scale: zoom, opacity: 1 };
    return [{ ...pos, clipPath: OPEN }, { ...pos, clipPath: OPEN }];
  }
  const pos = { x: pip.x, y: pip.y, scale, opacity: mode === "full" ? 0 : 1 };
  const box = { ...pos, clipPath: `inset(${crop.t}px ${crop.r}px ${crop.b}px ${crop.l}px round 70px 70px 70px 70px)` };
  return [box, box];
};
// Camera moves inside a webcam scene. Written out in "camera", or worked out from which side the text is on.
const MOVE = { cut: 0, snap: 0.2, slide: 0.9 };
const sideOf = (i) => i.side ?? (i.slot ? (i.slot[0] === "l" ? "left" : "right") : null);
const cameraOf = (s) => {
  if (s.mode !== "webcam") return [];
  if (s.camera) return s.camera;
  return s.items.filter(sideOf).map((i) => ({ at: Math.max(s.start, +(i.at - 0.45).toFixed(3)), zoom: 1.25, side: sideOf(i) === "left" ? "right" : "left", move: "slide" }));
};
const moves = plan.scenes.flatMap((s) => {
  const inside = cameraOf(s);
  for (const m of inside) {
    assert(m.at >= s.start && m.at < s.end, `${s.id}: camera move at ${m.at} is outside the scene`);
    assert(m.move in MOVE && m.zoom >= 1 && (!m.side || m.side in TARGET), `${s.id}: bad camera move at ${m.at}`);
  }
  const b = s.broll?.file && s.mode === "webcam" ? s.broll : null; // b-roll over a webcam scene shrinks you while it plays
  const list = [
    ...(inside[0]?.at === s.start ? [] : [{ at: s.start, zoom: s.zoom ?? 1, move: "cut" }]),
    ...inside.filter((m) => !b || m.at < b.start || m.at >= b.end),
    ...(b ? [{ at: b.start, mode: "pip" }, ...(b.end < s.end ? [{ at: b.end, zoom: s.zoom ?? 1, move: "cut" }] : [])] : []),
  ];
  return list.map((m) => ({ mode: s.mode, ...m })).sort((p, q) => p.at - q.at);
});
const cam = [];
let cur = moves[0];
moves.slice(1).forEach((m, k) => {
  const a = view(cur), b = view(m);
  if (JSON.stringify(a) === JSON.stringify(b)) return void (cur = m);
  const next = moves[k + 2]?.at ?? plan.duration;
  ["#cam", "#front"].forEach((el, n) => {
    if (m.mode === cur.mode) {
      const duration = Math.min(MOVE[m.move ?? "cut"], next - m.at); // never overlap the next move
      if (!duration) cam.push(`tl.set("${el}", ${JSON.stringify(b[n])}, ${m.at});`);
      else cam.push(`tl.fromTo("${el}", ${JSON.stringify(a[n])}, ${JSON.stringify({ ...b[n], duration, ease: m.move === "snap" ? "expo.out" : "power3.inOut", immediateRender: false })}, ${m.at});`);
      return;
    }
    const shrink = cur.mode !== "full" && m.mode !== "full";
    const from = cur.mode === "full" && m.mode === "webcam" ? { ...b[n], opacity: 0 } : a[n];
    const to = cur.mode === "webcam" && m.mode === "full" ? { ...a[n], opacity: 0 } : b[n];
    cam.push(`tl.fromTo("${el}", ${JSON.stringify(from)}, ${JSON.stringify({ ...to, duration: Math.min(shrink ? 0.7 : 0.3, next - m.at), ease: shrink ? "expo.inOut" : "power2.out", immediateRender: false })}, ${m.at});`);
  });
  if (m.mode !== cur.mode) {
    if (cur.mode === "pip") cam.push(`tl.to("#ring", { opacity: 0, duration: 0.1 }, ${m.at});`);
    if (m.mode === "pip") cam.push(`tl.to("#ring", { opacity: 1, duration: 0.25 }, ${(m.at + (cur.mode === "full" ? 0.1 : 0.6)).toFixed(3)});`);
  }
  cur = m;
});
// focus: the room falls back and blurs while something sits behind the speaker
for (const s of plan.scenes.filter((x) => x.focus)) {
  const [on, off] = s.focus;
  if (!plan.scenes.some((x) => x.focus?.[1] === on)) cam.push(`tl.fromTo("#plate-wrap", { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "power2.out", immediateRender: false }, ${on});`);
  if (off < plan.duration && !plan.scenes.some((x) => x.focus?.[0] === off)) cam.push(`tl.to("#plate-wrap", { opacity: 0, duration: 0.2, ease: "power2.in" }, ${(off - 0.2).toFixed(3)});`);
}

// --- write ---
const isVideo = (f) => /^\.(mp4|mov|webm|mkv)$/i.test(extname(f));
for (const s of plan.scenes) s.items.forEach((i, n) => {
  const file = i.file ?? i.logo;
  if (!file) return;
  const f = `${s.id}-${n + 1}${extname(file)}`;
  copyFileSync(file, `video/assets/${f}`);
  Object.assign(i, { src: `assets/${f}`, video: isVideo(file) });
});
const hosts = plan.scenes.filter((s) => s.layout).map((s) => {
  writeFileSync(`video/compositions/${s.id}.html`, scene(s, plan.animation));
  return `<div id="${s.id}" class="clip" data-composition-id="${s.id}" data-composition-src="compositions/${s.id}.html" data-start="${s.start}" data-duration="${(s.end - s.start).toFixed(3)}" data-track-index="2" data-track-kind="graphics" data-width="${W}" data-height="${H}" style="z-index:${s.mode === "webcam" ? 6 : 3}"></div>`;
});
const broll = plan.scenes.filter((s) => s.broll?.file).map((s) => {
  const f = `${s.id}-${basename(s.broll.file)}`;
  copyFileSync(s.broll.file, `video/assets/${f}`);
  const at = `data-start="${s.broll.start}" data-duration="${(s.broll.end - s.broll.start).toFixed(3)}" data-track-index="1" style="z-index:2"`;
  if (isVideo(f)) return `<video id="broll-${s.id}" class="clip full" muted playsinline src="assets/${encodeURIComponent(f)}" ${at}></video>`;
  // a still gets a slow push so it does not feel frozen
  cam.push(`tl.fromTo("#broll-${s.id}", { scale: 1 }, { scale: 1.06, duration: ${(s.broll.end - s.broll.start).toFixed(3)}, ease: "none" }, ${s.broll.start});`);
  return `<img id="broll-${s.id}" class="clip full" alt="" src="assets/${encodeURIComponent(f)}" ${at}>`;
});
if (lines.length) {
  writeFileSync("video/compositions/captions.html", captions(lines, plan.duration));
  hosts.push(`<div id="captions" class="clip" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="${plan.duration}" data-track-index="3" data-track-kind="captions" data-width="${W}" data-height="${H}" style="z-index:8"></div>`);
}
const v0 = view(moves[0]);
writeFileSync("video/index.html", `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=${W}, height=${H}" />
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
<style>
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${W}px;height:${H}px;overflow:hidden;background:${colors.ground}}
#ground{position:absolute;inset:0;background:radial-gradient(1300px 900px at ${style.glowAt ?? "12% 0%"},${mix(colors.anchor, style.glow * 100, "transparent")},transparent 70%),radial-gradient(1500px 1000px at 50% 30%,${mix(colors.card, 60, colors.ground)},${colors.ground} 75%);z-index:1}
#cam,#front{position:absolute;inset:0;transform-origin:0 0}
#cam{z-index:5}
#front{z-index:7}
#plate-wrap{position:absolute;inset:0;opacity:0}
#ring{position:absolute;left:${pip.x + crop.l * scale}px;top:${pip.y + crop.t * scale}px;width:${pip.w}px;height:${pip.h}px;border-radius:28px;box-shadow:0 16px 48px rgba(0,0,0,${style.shadow + 0.13});z-index:4;opacity:${moves[0].mode === "pip" ? 1 : 0}}
.full{position:absolute;left:0;top:0;width:${W}px;height:${H}px;object-fit:cover}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${plan.duration}" data-width="${W}" data-height="${H}">
<div id="ground"></div>
${broll.join("\n")}
${hosts.join("\n")}
${camera ? `<div id="ring"></div>
<div id="cam"><video id="clip" class="full" muted playsinline src="assets/clip.mp4" data-start="0" data-duration="${plan.duration}" data-track-index="0"></video><div id="plate-wrap"><video id="plate" class="full" muted playsinline src="assets/plate.mp4" data-start="0" data-duration="${plan.duration}" data-track-index="7"></video></div></div>
<div id="front"><video id="cutout" class="full" muted playsinline data-layout-allow-occlusion src="assets/cutout.webm" data-start="0" data-duration="${plan.duration}" data-track-index="8"></video></div>` : ""}
${plan.source ? `<audio id="voice" class="clip" src="assets/voice.wav" data-start="0" data-duration="${plan.duration}" data-track-index="4" data-volume="1"></audio>` : ""}
${audio.join("\n")}
</div>
<script>
const tl = gsap.timeline({ paused: true });
${camera ? `tl.set("#cam", ${JSON.stringify(v0[0])}, 0);
tl.set("#front", ${JSON.stringify(v0[1])}, 0);` : ""}
${cam.join("\n")}
window.__timelines["main"] = tl;
</script>
</body>
</html>
`);
console.log(`Built ${plan.scenes.length} scenes, ${cues.length} sounds. Render with:\n  npx hyperframes render video -o ${plan.output} -q high`);
