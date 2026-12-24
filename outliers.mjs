// Finds a channel's outliers: videos that did far better than the ones around them.
//   node outliers.mjs @channel @another [--top 3] [--last 150] [--min 2] [--json]
// Reads public figures with yt-dlp (https://github.com/yt-dlp/yt-dlp). Downloads no video.
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

export const median = (list) => {
  const s = [...list].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

// videos: newest first. Each is compared with the 10 before and 10 after it, not the whole channel,
// so growth over the years does not make every recent video look like a hit.
export function outliers(videos) {
  return videos
    .map((v, n) => {
      const near = [...videos.slice(Math.max(0, n - 10), n), ...videos.slice(n + 1, n + 11)].map((x) => x.views);
      return { ...v, usual: near.length >= 6 ? median(near) : null };
    })
    .filter((v) => v.usual)
    .map((v) => ({ ...v, times: +(v.views / v.usual).toFixed(1) }))
    .sort((a, b) => b.times - a.times);
}

function ytdlp(...args) {
  const r = spawnSync("yt-dlp", ["--ignore-config", "--skip-download", "-J", ...args], { encoding: "utf8", maxBuffer: 1 << 28 });
  if (r.error) throw new Error("yt-dlp is not installed. See https://github.com/yt-dlp/yt-dlp");
  if (r.status) throw new Error(r.stderr.trim().split("\n").at(-1));
  return JSON.parse(r.stdout);
}

export function channel(handle, last = 150) {
  if (!/^@[\w.-]+$/.test(handle)) throw new Error("not a channel handle");
  const c = ytdlp("--flat-playlist", "--playlist-end", String(last), `https://www.youtube.com/${handle}/videos`);
  const videos = c.entries.filter((e) => e.view_count > 0 && e.duration > 0).map((e) => ({ title: e.title, url: `https://www.youtube.com/watch?v=${e.id}`, views: e.view_count, seconds: e.duration }));
  return { handle, name: c.channel, subscribers: videos.length ? (ytdlp(videos[0].url).channel_follower_count ?? null) : null, videos };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { positionals, values: o } = parseArgs({ allowPositionals: true, options: { top: { type: "string", default: "3" }, last: { type: "string", default: "150" }, min: { type: "string", default: "2" }, json: { type: "boolean" } } });
  const short = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}K` : `${n}`);
  const all = [];
  for (const h of positionals) {
    try {
      const c = channel(h, +o.last);
      const best = outliers(c.videos).filter((v) => v.times >= +o.min).slice(0, +o.top);
      all.push({ handle: h, name: c.name, subscribers: c.subscribers, usual: c.videos.length ? median(c.videos.map((v) => v.views)) : null, best });
      if (!o.json) console.log(`\n${c.name} (${h}): ${c.subscribers ? short(c.subscribers) : "?"} subscribers\n${best.map((v) => `  ${v.times}x  ${short(v.views)} views (usual ${short(v.usual)})  ${Math.floor(v.seconds / 60)}:${String(Math.round(v.seconds % 60)).padStart(2, "0")}  ${v.title}\n        ${v.url}`).join("\n") || "  no outliers"}`);
    } catch (e) {
      console.error(`${h}: ${e.message}`);
    }
  }
  if (o.json) console.log(JSON.stringify(all, null, 2));
}
