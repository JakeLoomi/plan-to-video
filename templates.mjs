// Layout templates. Each takes a scene from plan.json and returns inner HTML.
// data-at = appears, data-out = leaves, data-strike = gets crossed out (all in video seconds).
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// The look comes from styles/<name>.json. See docs/STYLES.md.
let S, C;
export const FONTS = ["Inter", "Montserrat", "Outfit", "Nunito", "Oswald", "League Gothic", "Archivo Black", "Space Mono", "IBM Plex Mono", "JetBrains Mono", "EB Garamond", "Playfair Display", "Source Code Pro", "Roboto", "Open Sans", "Lato", "Poppins"];
const luminance = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, k) => sum + v * [0.2126, 0.7152, 0.0722][k], 0);
export const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
export function useStyle(style) {
  S = { font: "Inter", weight: 700, radius: 28, animation: "medium", tilt: 1, reveal: "rise", glow: 0.2, shadow: 0.37, room: { blur: 4, darken: 0.1 }, ...style };
  C = S.colors;
  const need = ["ground", "card", "ink", "muted", "line", "anchor", "onAnchor", "good", "bad"];
  for (const k of need) if (!/^#[0-9a-f]{6}$/i.test(C?.[k] ?? "")) throw new Error(`style: colors.${k} must be a colour like #1A2B3C`);
  if (!FONTS.includes(S.font)) throw new Error(`style: font must be one of ${FONTS.join(", ")}`);
  if (!["rise", "roll"].includes(S.reveal)) throw new Error("style: reveal must be rise or roll");
  for (const [text, back, min] of [["ink", "ground", 4.5], ["ink", "card", 4.5], ["muted", "card", 3], ["muted", "ground", 3], ["onAnchor", "anchor", 3], ["good", "card", 3], ["bad", "card", 3]])
    if (contrast(C[text], C[back]) < min) throw new Error(`style: ${text} on ${back} is too hard to read (${contrast(C[text], C[back]).toFixed(1)}:1, needs ${min}:1)`);
  return S;
}
export const mix = (a, pct, b) => `color-mix(in srgb, ${a} ${pct}%, ${b})`;
// An item can set "color": good, bad or anchor. Everything else stays neutral.
export const COLORS = ["anchor", "good", "bad"];
const tint = (i) => (i.color ? `;color:${C[i.color]}` : "");

const ICONS = {
  record: '<rect x="2" y="6" width="13" height="12" rx="3"/><path d="M15 11l6-4v10l-6-4z"/>',
  spark: '<path d="M12 3l2.2 6.3L20.5 12l-6.3 2.2L12 20.5l-2.2-6.3L3.500 12l6.300-2.700z"/>',
  monitor: '<rect x="2.500" y="4" width="19" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
  text: '<path d="M4 6h16M4 11h16M4 16h10"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
  check: '<path d="M4 12.500l5.500 5.500L20 7"/>',
  play: '<path d="M7 4l13 8-13 8z"/>',
  export: '<path d="M12 15V3M7 8l5-5 5 5M4 15v5h16v-5"/>',
  film: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 4v16M16 4v16M3 9h5M3 15h5M16 9h5M16 15h5"/>',
  terminal: '<rect x="2.500" y="4" width="19" height="16" rx="2"/><path d="M7 9l3 3-3 3M13 15h4"/>',
  wave: '<path d="M3 10v4M7.500 6v12M12 3v18M16.500 7v10M21 10v4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  sliders: '<path d="M5 3v7M5 14v7M12 3v3M12 10v11M19 3v11M19 18v3M2.500 12h5M9.500 8h5M16.500 16h5"/>',
  chat: '<path d="M4 5h16v11H10l-5 4v-4H4z"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
};
export const icons = Object.keys(ICONS);
const icon = (n, color) => (n ? `<i class="ic"${color ? ` style="background:${C[color]}"` : ""}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[n]}</svg></i>` : "");
const arrow = () => `<svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="${C.anchor}" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16M14 6l6 6-6 6"/></svg>`;

const when = (i) => `data-at="${i.at}"${i.out ? ` data-out="${i.out}"` : ""}`;
const text = (i) => `<span class="t" style="${tint(i).slice(1)}">${esc(i.text)}${i.strike_at ? `<u data-strike="${i.strike_at}"></u>` : ""}</span>`;
const title = (s) => (s.title ? `<h2 data-at="${s.title_at ?? s.start}" data-from="left">${esc(s.title)}</h2>` : "");

// Resting spots around a centred speaker (centre point of the card), plus which way it tilts.
export const SLOTS = { lt: [400, 250, 12], lm: [390, 520, 14], lb: [390, 790, 10], rt: [1500, 250, -12], rm: [1490, 520, -14], rb: [1500, 830, -10] };

const editor = `<div class="win"><header><b></b><b></b><b></b></header><div class="prev">${icon("play")}</div><div class="tl"><s style="width:62%"></s><s style="width:84%"></s><s style="width:46%"></s></div></div>`;
const clutter = (i) => {
  const spots = [[215, 170], [600, 120], [1330, 130], [1690, 215], [190, 430], [1700, 500], [250, 690], [1660, 760], [470, 300], [1450, 340], [210, 930], [1690, 960]];
  return spots
    .map(([x, y], n) => {
      const at = (i.at + ((i.full_at - i.at) * n) / spots.length).toFixed(2);
      const bars = [88, 70, 94, 55].slice(0, 2 + (n % 3)).map((w) => `<s style="width:${w}%"></s>`).join("");
      return `<div class="spot" style="left:${x}px;top:${y}px" data-tilt="${((n * 37) % 25) - 12}"><div class="card junk" data-at="${at}" data-out="${i.out}">${bars}</div></div>`;
    })
    .join("");
};

// Each letter is a short reel of letters that spins to the right one.
const roll = (words) => {
  const pool = [...words.replace(/\s/g, "")];
  return [...words]
    .map((c, n) => (c === " " ? "&nbsp;" : `<span class="reel"><span class="strip">${[1, 2, 3].map((k) => `<i data-c="${esc(pool[(n + k * 2) % pool.length])}"></i>`).join("")}<b>${esc(c)}</b></span></span>`))
    .join("");
};
// Size and resting place of the framed product. It moves right when there are words on the left.
export const deviceOf = (s) => {
  const [w, h] = { phone: [436, 944], browser: [1320, 860], plain: [1400, 788] }[s.device ?? "phone"];
  const words = s.title || s.items.some((i) => i.text);
  const k = words && s.device && s.device !== "phone" ? 0.76 : 1;
  return { w: w * k, h: h * k, cx: words ? (k < 1 ? 1290 : 1330) : 960, cy: 540 };
};

export const layouts = {
  bullets: (s) => `${title(s)}<ul>${s.items.map((i) => `<li class="card" ${when(i)}>${icon(i.icon, i.color)}${text(i)}</li>`).join("")}</ul>`,

  tiles: (s) =>
    `${title(s)}<div class="tiles ${s.connector === "vs" ? "vs" : ""} ${s.items.length < 4 ? "few" : ""}">${s.items
      .map((i, n) => {
        const join = n ? `<div class="join" data-at="${i.at}" data-from="left">${s.connector === "vs" ? "vs" : arrow()}</div>` : "";
        return `${join}<div class="face"><div class="card tile" ${when(i)} data-focus>${icon(i.icon, i.color)}${text({ ...i, color: null })}</div></div>`;
      })
      .join("")}</div>`,

  graph: (s) => {
    const max = Math.max(...s.items.map((i) => i.value));
    return `<div class="card board" data-at="${s.start + 0.1}">${title(s)}${s.note ? `<p class="note">${esc(s.note)}</p>` : ""}<div class="graph">${s.items
      .map(
        (i) => `<div class="col"><div class="plot"><strong data-at="${i.at}">${esc(i.value)}${esc(s.unit ?? "")}</strong><div class="bar" data-grow="${i.at}" style="${i.color ? `background:${C[i.color]};` : ""}height:${Math.round((i.value / max) * 390)}px"></div></div><span data-at="${i.at}">${esc(i.text)}</span></div>`,
      )
      .join("")}</div></div>`;
  },

  // A front card on a small stack. "swap" items share one line, so a struck value can be replaced.
  statement: (s) => {
    const swap = s.items.filter((i) => i.swap);
    const rest = s.items.filter((i) => !i.swap);
    const line = (i) => `<p class="${i.size === "small" ? "small" : ""}" ${when(i)}>${text(i)}</p>`;
    return `<div class="stack"><div class="card under u2" data-at="${s.start + 0.1}"></div><div class="card under u1" data-at="${s.start + 0.16}"></div><div class="card main" data-at="${s.start + 0.22}">${title(s)}${swap.length ? `<div class="swap">${swap.map(line).join("")}</div>` : ""}${rest.map(line).join("")}</div></div>`;
  },

  // Very large words behind the speaker: centred, or on one side ("side": "left" / "right").
  behind: (s) =>
    `<div class="big">${s.items
      .map((i) => {
        const words = i.text.split(" ");
        const size = i.side ? Math.min(words.length > 1 ? 165 : 250, Math.floor(620 / (0.56 * Math.max(...words.map((w) => w.length))))) : 400;
        return `<p class="${i.side ?? ""}" style="font-size:${size}px" ${when(i)}>${text(i)}</p>`;
      })
      .join("")}</div>`,

  // A title card or end card: lines stacked in the middle, letters rolling in if the style says so. "logo" shows an image.
  title: (s) =>
    `<div class="lines">${s.items
      .map((i) => (i.logo ? `<img class="logo" src="${i.src}" alt="" ${when(i)}>` : `<p class="${i.size === "small" ? "small" : ""}" style="font-size:${i.size === "small" ? 52 : Math.min(210, Math.floor(1500 / (0.56 * i.text.length)))}px${tint(i)}" ${S.reveal === "roll" ? `data-roll="${i.at}"${i.out ? ` data-out="${i.out}"` : ""}` : when(i)}>${S.reveal === "roll" ? roll(i.text) : esc(i.text)}</p>`))
      .join("")}</div>`,

  // A product screen in a phone, browser or plain frame, with a camera that pushes in on what matters.
  device: (s) => {
    const d = deviceOf(s);
    const pct = ([x, y]) => `left:${x * 100}%;top:${y * 100}%`;
    const words = s.title || s.items.some((i) => i.text);
    return `${words ? `<div class="side">${title(s)}${s.items.filter((i) => i.text).map((i) => `<p ${when(i)}>${text(i)}</p>`).join("")}</div>` : ""}
<div class="drift"><div class="rig ${s.device ?? "phone"}" style="width:${d.w}px;height:${d.h}px">${s.device === "browser" ? "<header><b></b><b></b><b></b></header>" : ""}<div class="screen">${s.items
      .filter((i) => i.need || i.file)
      .map((i, n) => {
        const media = !i.src ? `<div class="empty">${esc(i.need)}</div>` : i.video ? `<video id="${s.id}-v${n}" muted playsinline src="${i.src}" data-start="${(i.at - s.start).toFixed(3)}" data-duration="${((i.out ?? s.end) - i.at).toFixed(3)}" data-track-index="${n}"></video>` : `<img src="${i.src}" alt="">`;
        return `<div class="view" data-view="${i.at}" data-enter="${n ? (i.enter ?? "fade") : "none"}">${media}</div>`;
      })
      .join("")}${s.items.filter((i) => i.tap).map((i) => `<span class="tap" style="${pct(i.tap)}" data-tap="${i.at}"></span>`).join("")}</div></div></div>`;
  },

  // Cards around the speaker. Each item names a slot, or is a drawn prop (editor, clutter).
  float: (s) =>
    s.items
      .map((i) => {
        if (i.kind === "clutter") return clutter(i);
        const [x, y, tilt] = SLOTS[i.slot];
        const inner = i.kind === "editor" ? `<div class="card editor" ${when(i)}>${editor}</div>` : `<div class="card chip" ${when(i)}>${icon(i.icon, i.color)}${text(i)}</div>`;
        return `<div class="spot" style="left:${x}px;top:${y}px" data-tilt="${tilt}">${inner}</div>`;
      })
      .join(""),
};

// How far things travel, how long they take, and how much the stage turns.
export const LEVELS = {
  light: { move: 0.35, dur: 0.4, turn: 0.3, ease: "power2.out" },
  medium: { move: 1, dur: 0.6, turn: 1, ease: "expo.out" },
  heavy: { move: 1.5, dur: 0.7, turn: 1.5, ease: "back.out(1.4)" },
};

const css = (id) => `
#root{position:absolute;inset:0;font-family:"${S.font}",sans-serif;color:${C.ink}}
.${id}{position:absolute;inset:0;perspective:1700px;perspective-origin:50% 45%}
.${id} *{margin:0;padding:0;box-sizing:border-box}
.${id} .world{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;padding:100px 170px;transform-style:preserve-3d}
.${id}.pip .world{padding-bottom:400px}
.${id}.pip.bullets .world{padding:90px 760px 90px 170px}
.${id}.pip.statement .world{padding:100px 560px 260px 170px}
.${id} .card{background:${C.card};border-radius:${S.radius}px;box-shadow:inset 0 1px 0 rgba(255,255,255,.09),0 18px 40px rgba(0,0,0,${S.shadow}),0 50px 100px rgba(0,0,0,${S.shadow})}
.${id} h2{font-size:68px;font-weight:${S.weight};letter-spacing:-.025em;margin-bottom:52px}
.${id} .t{position:relative;display:inline-block}
.${id} .t u{position:absolute;left:-3%;top:52%;width:106%;height:.09em;border-radius:9px;background:${C.ink}}
.${id} .ic{display:flex;align-items:center;justify-content:center;flex:none;width:88px;height:88px;border-radius:${Math.min(44, S.radius * 0.85)}px;background:${C.anchor};color:${C.onAnchor}}
.${id} .ic svg{width:50px;height:50px}
.${id} ul{list-style:none;display:flex;flex-direction:column;gap:38px;transform-style:preserve-3d}
.${id} li{display:flex;align-items:center;gap:34px;font-size:60px;font-weight:${S.weight};letter-spacing:-.02em;padding:26px 34px}
.${id}.full.bullets .world{padding:90px 300px}
.${id}.full.bullets h2{font-size:104px}
.${id}.full li{font-size:76px;padding:34px 44px}
.${id}.full.statement .world{padding:100px 240px 160px}
.${id}.full .main{padding:90px 110px}
.${id}.full .main h2{font-size:64px}
.${id} .tiles{display:flex;align-items:center;gap:22px;transform-style:preserve-3d}
.${id} .face{flex:1 1 0;min-width:0;transform-style:preserve-3d}
.${id} .tile{height:290px;padding:34px;display:flex;flex-direction:column;justify-content:space-between;font-size:47px;font-weight:${S.weight};letter-spacing:-.02em;line-height:1.1}
.${id}.full .tile{height:330px;font-size:39px;padding:26px}
.${id}.full .few .tile{height:460px;font-size:72px;padding:48px}
.${id}.full .few .ic{width:120px;height:120px}
.${id}.full .few .ic svg{width:68px;height:68px}
.${id} .vs{gap:46px}
.${id} .vs .tile{align-items:center;justify-content:center;gap:30px;font-size:80px;height:350px}
.${id} .join{flex:none;display:flex;font-size:52px;font-weight:${S.weight};color:${C.muted}}
.${id} .board{padding:56px 70px 44px}
.${id} .board h2{margin-bottom:8px}
.${id} .note{font-size:32px;color:${C.muted}}
.${id} .graph{display:flex;gap:70px}
.${id} .col{flex:1;text-align:center;font-size:36px;color:${C.muted}}
.${id} .plot{height:500px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;border-bottom:4px solid ${C.line};margin-bottom:18px}
.${id} .plot strong{font-size:64px;color:${C.ink};margin-bottom:14px}
.${id} .bar{width:170px;background:${mix(C.ink, 28, C.card)};border-radius:${S.radius / 2}px ${S.radius / 2}px 0 0}
.${id} .stack{position:relative;transform-style:preserve-3d}
.${id} .main{position:relative;padding:62px 72px}
.${id} .main h2{font-size:52px;color:${C.muted};margin-bottom:10px}
.${id} .under{position:absolute;inset:0}
.${id} .u1{background:${mix(C.card, 65, C.ground)}}
.${id} .u2{background:${mix(C.card, 35, C.ground)}}
.${id} .statement p,.${id} .main p{font-size:176px;font-weight:${S.weight};letter-spacing:-.05em;line-height:1.08;white-space:nowrap}
.${id}.full .main p{font-size:230px}
.${id}.full .main p.small{font-size:76px}
.${id} .main p.small{font-size:64px;font-weight:400;letter-spacing:-.02em;color:${C.muted};margin-top:14px}
.${id} .swap{display:grid}
.${id} .swap p{grid-area:1/1}
.${id} .spot{position:absolute;width:0;height:0;display:flex;align-items:center;justify-content:center;transform-style:preserve-3d}
.${id} .chip{display:flex;align-items:center;gap:26px;padding:28px 44px 28px 30px;font-size:66px;font-weight:${S.weight};letter-spacing:-.02em;white-space:nowrap;flex:none}
.${id} .junk{width:310px;padding:28px;display:flex;flex-direction:column;gap:16px;flex:none}
.${id} .junk s{height:16px;border-radius:8px;background:${mix(C.bad, 60, C.card)}}
.${id} .editor{width:660px;padding:20px;flex:none}
.${id} .editor header{display:flex;gap:10px;padding:2px 4px 16px}
.${id} .editor header b{width:14px;height:14px;border-radius:50%;background:${mix(C.ink, 28, C.card)}}
.${id} .editor .prev{height:230px;border-radius:12px;background:${C.ground};display:flex;align-items:center;justify-content:center}
.${id} .editor .ic{background:none;color:${C.muted}}
.${id} .editor .tl{display:flex;flex-direction:column;gap:10px;margin-top:16px}
.${id} .editor s{height:24px;border-radius:6px;background:${C.anchor}}
.${id} .editor s:nth-child(2){background:${C.good};margin-left:9%}
.${id} .editor s:nth-child(3){background:${C.muted};margin-left:22%}
.${id} .big{position:absolute;inset:0;display:grid;justify-items:center;align-content:start;padding-top:36px}
.${id} .big p{grid-area:1/1;font-size:400px;font-weight:${S.weight};letter-spacing:-.045em;line-height:1;color:#fff;white-space:nowrap;text-shadow:0 4px 36px rgba(0,0,0,.45)}
.${id} .big p.left,.${id} .big p.right{position:absolute;top:210px;transform-origin:50% 50%}
.${id} .big p.left{left:70px}
.${id} .big p.right{right:70px;text-align:right}
.${id} .big p.left .t,.${id} .big p.right .t{white-space:normal;width:min-content}
.${id} .big .t u{height:.06em}
.${id} .lines{display:flex;flex-direction:column;align-items:center;text-align:center;gap:18px}
.${id} .lines p{font-weight:${S.weight};letter-spacing:-.04em;line-height:1.15;white-space:nowrap}
.${id} .lines p.small{font-weight:400;letter-spacing:-.01em;color:${C.muted}}
.${id} .logo{max-width:520px;max-height:320px}
.${id} .reel{display:inline-block;height:1.15em;vertical-align:top;clip-path:inset(0 -.06em)}
.${id} .strip{display:block;position:relative}
.${id} .strip b{font-weight:inherit;display:block}
.${id} .strip i{font-style:normal;position:absolute;left:0;right:0;text-align:center}
.${id} .strip i::before{content:attr(data-c)}
.${id} .strip i:nth-child(1){top:1.15em}
.${id} .strip i:nth-child(2){top:2.3em}
.${id} .strip i:nth-child(3){top:3.45em}
.${id}.device .world{padding:0}
.${id} .side{position:absolute;left:150px;top:0;bottom:0;width:640px;display:flex;flex-direction:column;justify-content:center;gap:22px;z-index:2}
.${id} .side h2{font-size:88px;line-height:1.05;margin:0}
.${id} .side p{font-size:46px;color:${C.muted};line-height:1.3}
.${id} .drift{position:absolute;inset:0}
.${id} .rig{position:absolute;left:0;top:0;transform-origin:0 0;overflow:hidden;background:${C.card};box-shadow:0 0 0 2px ${C.line},0 40px 110px rgba(0,0,0,${S.shadow})}
.${id} .rig.phone{padding:12px;border-radius:72px}
.${id} .rig.browser,.${id} .rig.plain{border-radius:${S.radius}px}
.${id} .rig header{height:52px;display:flex;align-items:center;gap:12px;padding:0 22px}
.${id} .rig header b{width:14px;height:14px;border-radius:50%;background:${mix(C.ink, 28, C.card)}}
.${id} .screen{position:relative;width:100%;height:100%;overflow:hidden;background:${C.ground}}
.${id} .browser .screen{height:calc(100% - 52px)}
.${id} .phone .screen{border-radius:60px}
.${id} .view{position:absolute;inset:0}
.${id} .view img,.${id} .view video{width:100%;height:100%;object-fit:cover;object-position:top;display:block}
.${id} .empty{height:100%;display:flex;align-items:center;justify-content:center;text-align:center;padding:12%;font-size:34px;color:${C.muted}}
.${id} .tap{position:absolute;width:64px;height:64px;margin:-32px;border-radius:50%;background:${C.anchor};opacity:0}
`;

// The camera on a product: each "zoom" item brings a point of the screen to the middle, then holds.
function deviceMoves(s) {
  const d = deviceOf(s);
  const place = (zoom, [x, y]) => ({ x: +(d.cx - x * d.w * zoom).toFixed(2), y: +(d.cy - y * d.h * zoom).toFixed(2), scale: zoom });
  let cur = place(1, [0.5, 0.5]);
  const out = [
    `const rig = box.querySelector(".rig");`,
    `tl.fromTo(box.querySelector(".drift"), { scale: 1 }, { scale: 1.03, transformOrigin: "${d.cx}px ${d.cy}px", duration: ${(s.end - s.start).toFixed(3)}, ease: "none" }, 0);`,
    `tl.fromTo(rig, ${JSON.stringify({ ...cur, y: cur.y + 120, opacity: 0 })}, ${JSON.stringify({ ...cur, opacity: 1, duration: 0.7, ease: "expo.out" })}, 0);`,
  ];
  const zooms = s.items.filter((i) => i.zoom);
  zooms.forEach((i, n) => {
    const to = place(i.zoom, i.to ?? [0.5, 0.5]);
    const at = i.at - s.start, room = (zooms[n + 1]?.at ?? s.end) - i.at;
    out.push(`tl.fromTo(rig, ${JSON.stringify(cur)}, ${JSON.stringify({ ...to, duration: Math.min(0.9, room), ease: "power3.inOut", immediateRender: false })}, ${at.toFixed(3)});`);
    cur = to;
  });
  out.push(`all("[data-view]").forEach((el) => {
    const at = t(el.dataset.view), how = el.dataset.enter;
    if (how === "fade") tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "power1.inOut" }, at);
    if (how === "slide") tl.fromTo(el, { xPercent: 100 }, { xPercent: 0, duration: 0.55, ease: "expo.out" }, at);
    if (how === "sheet") tl.fromTo(el, { yPercent: 100 }, { yPercent: 0, duration: 0.6, ease: "expo.out" }, at);
  });
  all("[data-tap]").forEach((el) => {
    tl.fromTo(el, { opacity: 0, scale: 1.5 }, { opacity: 0.75, scale: 0.8, duration: 0.18, ease: "power2.out" }, Math.max(0, t(el.dataset.tap) - 0.18));
    tl.to(el, { opacity: 0, scale: 1.7, duration: 0.35, ease: "power2.out" }, t(el.dataset.tap));
  });`);
  return out.join("\n  ");
}

export function scene(s, level, id = s.id) {
  const L = LEVELS[level];
  const tilt = s.layout === "device" || s.layout === "title" ? 0 : L.turn * S.tilt;
  const cls = `s-${id}`; // prefixed, so a scene called "graph" cannot clash with the .graph styles
  const len = +(s.end - s.start).toFixed(3);
  const stage = s.mode !== "webcam" && s.layout !== "device"; // graphics turn as one object; cards around the speaker stay put
  return `<template>
<style>${css(cls)}</style>
<div id="root" data-composition-id="${id}" data-width="1920" data-height="1080">
<div class="${cls} ${s.mode} ${s.layout}"><div class="world">${layouts[s.layout](s)}</div></div>
</div>
<script>
(() => {
  const tl = gsap.timeline({ paused: true });
  const box = document.querySelector(".${cls}");
  const world = box.querySelector(".world");
  const all = (q) => [...box.querySelectorAll(q)];
  const t = (v) => Math.max(0, +v - ${s.start});
  const M = ${L.move}, D = ${L.dur}, E = "${L.ease}";

  ${stage ? `tl.fromTo(world, { rotationY: ${-7 * tilt}, rotationX: ${4 * tilt}, z: ${-60 * tilt} }, { rotationY: ${3 * tilt}, rotationX: ${tilt}, z: 0, duration: ${len}, ease: "sine.out" }, 0);` : ""}
  all(".spot").forEach((el) => gsap.set(el, { rotationY: +el.dataset.tilt, xPercent: 0 }));
  if (box.querySelector(".vs")) all(".face").forEach((el, n) => gsap.set(el, { rotationY: n ? -16 : 16 }));
  all(".u1").forEach((el) => gsap.set(el, { scaleX: 0.95, y: 26 }));
  all(".u2").forEach((el) => gsap.set(el, { scaleX: 0.9, y: 52 }));

  all("[data-at]").forEach((el) => {
    const side = el.matches(".big .left") ? -1 : el.matches(".big .right") ? 1 : 0;
    const at = t(el.dataset.at);
    const card = el.classList.contains("card"), big = el.closest(".big"), left = el.dataset.from === "left";
    const rest = el.classList.contains("u1") ? 26 : el.classList.contains("u2") ? 52 : 0;
    const depth = el.classList.contains("under") ? (el.classList.contains("u2") ? -120 : -60) : 0;
    const from = side ? { x: side * 260 * M, scale: 0.9 } : big ? { y: 130 * M, scale: 0.86 } : left ? { x: -46 * M } : card ? { y: 90 * M, z: -420 * M, rotationX: -34 * M } : { y: 34 * M };
    const to = side ? { x: 0, scale: 1 } : big ? { y: 0, scale: 1 } : left ? { x: 0 } : card ? { y: rest, z: depth, rotationX: 0 } : { y: 0 };
    tl.fromTo(el, from, { ...to, duration: D, ease: E }, at);
    tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.18, ease: "none" }, at);
    if (el.dataset.out) tl.to(el, { opacity: 0, scale: 0.8, y: -40 * M, duration: 0.24, ease: "power2.in" }, t(el.dataset.out));
  });
  // Rolling letters, one after another.
  all("[data-roll]").forEach((el) => {
    el.querySelectorAll(".strip").forEach((strip, n) => {
      const at = t(el.dataset.roll) + n * 0.04;
      tl.fromTo(strip, { yPercent: -300, filter: "blur(10px)" }, { yPercent: 0, filter: "blur(0px)", duration: 0.7 + 0.02 * n, ease: "power4.out" }, at);
      tl.fromTo(strip, { opacity: 0 }, { opacity: 1, duration: 0.12, ease: "none" }, at);
    });
    if (el.dataset.out) tl.to(el, { opacity: 0, y: -40, filter: "blur(8px)", duration: 0.24, ease: "power2.in" }, t(el.dataset.out));
  });
  ${s.layout === "device" ? deviceMoves(s) : ""}
  // The newest tile stands forward, then steps back when the next arrives.
  const focus = all("[data-focus]");
  focus.forEach((el, n) => {
    const next = focus[n + 1];
    if (next && t(next.dataset.at) - t(el.dataset.at) > 0.3) {
      tl.fromTo(el.parentNode, { z: 0 }, { z: 90 * M, duration: 0.3, ease: "power2.out" }, t(el.dataset.at) + 0.05);
      tl.to(el.parentNode, { z: 0, duration: 0.35, ease: "power2.inOut" }, t(next.dataset.at));
    }
  });
  all(".ic path, .ic rect, .ic circle").forEach((el) => {
    const host = el.closest("[data-at]");
    if (!host) return;
    el.setAttribute("pathLength", "100");
    tl.fromTo(el, { strokeDasharray: "100 120", strokeDashoffset: 110 }, { strokeDashoffset: 0, duration: 0.6, ease: "power2.inOut" }, t(host.dataset.at) + 0.12);
  });
  all("[data-grow]").forEach((el) => tl.fromTo(el, { scaleY: 0, transformOrigin: "50% 100%" }, { scaleY: 1, duration: 0.7, ease: E }, t(el.dataset.grow)));
  // Crossed out means wrong: the words turn red as the line goes through.
  all("[data-strike]").forEach((el) => tl.to(el.parentNode, { color: "${C.bad}", duration: 0.25 }, t(el.dataset.strike)));
  all("[data-strike]").forEach((el) => tl.fromTo(el, { scaleX: 0, transformOrigin: "0% 50%" }, { scaleX: 1, duration: 0.25, ease: "power2.inOut" }, t(el.dataset.strike)));
  tl.fromTo(box, { opacity: 1 }, { opacity: 0, duration: 0.18, ease: "power2.in", immediateRender: false }, ${(len - 0.2).toFixed(3)});
  window.__timelines["${id}"] = tl;
})();
</script>
</template>
`;
}

// Live captions: short lines at the bottom, each word brightening as it is spoken.
// words: [{start, end, word}], view(t) -> "webcam", "pip" or "full", plus "footage" when a picture is behind; null hides the caption
export function captionLines(words, view) {
  const lines = [];
  let line = null;
  for (const w of words) {
    const where = view(w.start);
    const last = line?.words.at(-1);
    const length = line ? line.words.reduce((n, x) => n + x.word.length + 1, w.word.length) : 0;
    if (!line || where !== line.where || length > 40 || w.start - last.end > 0.5 || /[.?!]$/.test(last.word) || (/[,;:]$/.test(last.word) && length - w.word.length > 12)) lines.push((line = { where, words: [] }));
    line.words.push(w);
  }
  const shown = lines.filter((l) => l.where);
  // a line stays until the next one, but not through a long silence
  return shown.map((l, n) => ({ ...l, start: l.words[0].start, end: Math.min(shown[n + 1]?.words[0].start ?? Infinity, l.words.at(-1).end + 0.4) }));
}

export function captions(lines, duration) {
  const tidy = (w) => w.replace(/[.,;:]+$/, "");
  return `<template>
<style>
#root{position:absolute;inset:0;font-family:"${S.font}",sans-serif}
.captions p{position:absolute;margin:0;bottom:46px;left:0;width:1920px;text-align:center;font-size:48px;font-weight:${S.weight};letter-spacing:-.01em;line-height:1.2;white-space:nowrap;opacity:0;color:${C.ink}}
.captions p.on-footage{color:#fff;text-shadow:0 2px 6px rgba(0,0,0,.75),0 4px 28px rgba(0,0,0,.6)}
.captions p.on-pip{width:1300px}
</style>
<div id="root" data-composition-id="captions" data-width="1920" data-height="1080">
<div class="captions">${lines.map((l) => `<p class="${l.where.split(" ").map((c) => `on-${c}`).join(" ")}" data-on="${l.start}" data-off="${l.end}">${l.words.map((w, n) => `<span data-word="${w.start}">${esc(n === l.words.length - 1 ? tidy(w.word) : w.word)}</span>`).join(" ")}</p>`).join("\n")}</div>
</div>
<script>
(() => {
  const tl = gsap.timeline({ paused: true });
  document.querySelectorAll(".captions p").forEach((p) => {
    tl.set(p, { opacity: 1 }, +p.dataset.on);
    tl.set(p, { opacity: 0 }, +p.dataset.off);
    p.querySelectorAll("span").forEach((w) => tl.fromTo(w, { opacity: 0.7 }, { opacity: 1, duration: 0.08, ease: "none" }, +w.dataset.word));
  });
  tl.set({}, {}, ${duration});
  window.__timelines["captions"] = tl;
})();
</script>
</template>
`;
}
