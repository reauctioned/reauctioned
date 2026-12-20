#!/usr/bin/env node
/**
 * Generates the animated terminal-style GitHub profile:
 *   terminal.svg      – fastfetch card (Braille ER logo + live GitHub stats)   [neon]
 *   cards/about.svg   – auto-switching tabs: whoami / what_i_do / stack        [clean]
 *   cards/htop.svg    – htop-style "currently running" monitor                 [neon]
 *   cards/games.svg   – auto-switching tabs: now playing                       [frontier western]
 *   cards/lore.svg    – tail -f style log with drifting petals                 [ink & steel / samurai]
 *   cards/footer.svg  – typewriter outro                                       [neon]
 * Zero dependencies (Node 18+). Run: node scripts/generate.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const USER = process.env.GITHUB_USERNAME || "reauctioned";
const TOKEN = process.env.GITHUB_TOKEN || "";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const r2 = (n) => Math.round(n * 100) / 100;
const MONO = `'JetBrains Mono','Fira Code','Cascadia Code',Consolas,'DejaVu Sans Mono',monospace`;

// ───────────────────────────── themes ─────────────────────────────
const THEMES = {
  neon: {
    font: MONO, titleFont: MONO,
    bg0: "#0B0E14", bg1: "#111622", bar: "#161B22", line: "#30363D", track: "#1C2330",
    fg: "#E6EDF3", dim: "#8B949E", mute: "#6E7681",
    accent: "#FCEE09", accent2: "#00F0FF", accent3: "#FF003C", accent4: "#BD00FF", good: "#00FF9C", onAccent: "#0B0E14",
    border: "gradient", borderColors: ["#FCEE09", "#00F0FF", "#FF003C"], borderWidth: 2,
    dots: ["#FF5F56", "#FFBD2E", "#27C93F"], scan: true, sweep: true, jitter: true, glow: true,
  },
  clean: {
    font: MONO, titleFont: `'Segoe UI','Inter',-apple-system,'Helvetica Neue',Arial,sans-serif`,
    bg0: "#1C2128", bg1: "#1C2128", bar: "#22272E", line: "#373E47", track: "#2D333B",
    fg: "#CDD9E5", dim: "#909DAB", mute: "#768390",
    accent: "#6CB6FF", accent2: "#8DDB8C", accent3: "#F69D50", accent4: "#DCBDFB", good: "#8DDB8C", onAccent: "#1C2128",
    border: "#444C56", borderWidth: 1,
    dots: ["#545D68", "#545D68", "#545D68"], scan: false, sweep: false, jitter: false, glow: false,
  },
  frontier: {
    font: `Georgia,'Times New Roman',serif`, titleFont: `Rockwell,'Rockwell Extra Bold','Roboto Slab',Georgia,serif`,
    bg0: "#EADBB8", bg1: "#D8BF8C", bar: "#C9A86A", line: "#9C7A4C", track: "#CDB283",
    fg: "#3A2414", dim: "#5E4128", mute: "#7A5C3E",
    accent: "#8B1E1E", accent2: "#3A2414", accent3: "#A0522D", accent4: "#6B4423", good: "#4E6B2E", onAccent: "#F3E6C8",
    border: "#3A2414", borderWidth: 2.5, double: true,
    dots: ["#6B4423", "#6B4423", "#6B4423"], scan: false, sweep: false, jitter: false, glow: false,
  },
  ink: {
    font: MONO, titleFont: `'Yu Mincho','Hiragino Mincho ProN','MS Mincho','Noto Serif JP',Georgia,serif`,
    bg0: "#120E0D", bg1: "#1D1513", bar: "#1A1311", line: "#3A2C27", track: "#2A1F1C",
    fg: "#EDE3D0", dim: "#B8A88F", mute: "#8C7B6B",
    accent: "#D7372B", accent2: "#C9A24B", accent3: "#FF4A3D", accent4: "#EDE3D0", good: "#C9A24B", onAccent: "#EDE3D0",
    border: "#C9A24B", borderWidth: 1.5, double: true,
    dots: ["#D7372B", "#C9A24B", "#EDE3D0"], scan: false, sweep: false, jitter: false, glow: true,
  },
};

// ───────────────────────────── stats ─────────────────────────────
const DEFAULTS = {
  name: "Saurav Khatri", login: USER, repos: 26, followers: 19, following: 23, stars: 82,
  location: "Lalitpur, Nepal", createdAt: null,
  langs: [["JavaScript", 40], ["Python", 30], ["QML", 15], ["HTML", 15]],
};

async function gh(path) {
  try {
    const res = await fetch(`https://api.github.com${path}`, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": `${USER}-profile-terminal`,
        ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
      },
    });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

async function getStats() {
  const s = structuredClone(DEFAULTS);
  const u = await gh(`/users/${USER}`);
  if (u && u.login) {
    s.name = u.name || s.name;
    s.login = u.login;
    s.repos = u.public_repos ?? s.repos;
    s.followers = u.followers ?? s.followers;
    s.following = u.following ?? s.following;
    s.location = u.location || s.location;
    s.createdAt = u.created_at || null;
  }
  const repos = await gh(`/users/${USER}/repos?per_page=100&type=owner`);
  if (Array.isArray(repos)) {
    s.stars = repos.reduce((a, r) => a + (r.stargazers_count || 0), 0);
    const counts = {};
    for (const r of repos) if (r.language && !r.fork) counts[r.language] = (counts[r.language] || 0) + 1;
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 4);
    if (top.length) s.langs = top.map(([l, c]) => [l, Math.round((c / total) * 100)]);
  }
  return s;
}

function uptime(createdAt) {
  if (!createdAt) return "coffee-powered, 24/7";
  const days = Math.floor((Date.now() - new Date(createdAt).getTime()) / 86400000);
  return `${Math.floor(days / 365)}y ${days % 365}d // coffee-powered`;
}

function nptNow() {
  const d = new Date(Date.now() + (5 * 60 + 45) * 60000);
  const p = (n) => String(n).padStart(2, "0");
  return {
    stamp: `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())} NPT`,
    kernel: `${d.getUTCFullYear()}.${p(d.getUTCMonth() + 1)}`,
  };
}

// ───────────────────────────── shared chrome ─────────────────────────────
function windowSvg({ th, w, h, title, label, css = "", body, defs = "", overlay = "" }) {
  const border =
    th.border === "gradient"
      ? `<rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="12" fill="none" stroke="url(#border)" stroke-width="${th.borderWidth}"/>`
      : `<rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="12" fill="none" stroke="${th.border}" stroke-width="${th.borderWidth}"/>` +
        (th.double ? `\n  <rect x="7" y="7" width="${w - 14}" height="${h - 14}" rx="8" fill="none" stroke="${th.border}" stroke-width="0.8" opacity="0.55"/>` : "");
  const [b0, b1, b2] = th.borderColors || [th.accent, th.accent2, th.accent3];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">
  <defs>
    <linearGradient id="border" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${b0}"/><stop offset="50%" stop-color="${b1}"/><stop offset="100%" stop-color="${b2}"/>
    </linearGradient>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${th.bg0}"/><stop offset="100%" stop-color="${th.bg1}"/>
    </linearGradient>
    <linearGradient id="sweepGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${th.accent2}" stop-opacity="0"/><stop offset="50%" stop-color="${th.accent2}" stop-opacity="0.05"/><stop offset="100%" stop-color="${th.accent2}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="heat" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#00FF9C"/><stop offset="55%" stop-color="#FCEE09"/><stop offset="100%" stop-color="#FF003C"/>
    </linearGradient>
    <pattern id="scan" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1" fill="#FFFFFF" opacity="0.025"/></pattern>
    <filter id="glow" x="-10%" y="-10%" width="120%" height="120%">
      <feGaussianBlur stdDeviation="1.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <clipPath id="frame"><rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="12"/></clipPath>
${defs}
    <style>
      text { font-family: ${th.font}; }
      .title { font-size: 12px; fill: ${th.dim}; font-family: ${th.titleFont}; }
      .tf { font-family: ${th.titleFont}; }
      .cursor { animation: blink 1.1s steps(1, end) infinite; }
      .sweep { animation: sweep 7s linear infinite; }
      .grow, .meter, .prog, .fillbar { transform-box: fill-box; transform-origin: 0 50%; }
      @keyframes blink { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }
      @keyframes sweep { 0% { transform: translateY(-140px); } 100% { transform: translateY(${h + 140}px); } }
${css}
    </style>
  </defs>
  <rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="12" fill="url(#bg)"/>
  <g clip-path="url(#frame)">
    <rect x="0" y="0" width="${w}" height="36" fill="${th.bar}"/>
    <line x1="0" y1="36" x2="${w}" y2="36" stroke="${th.line}"/>
${body}
${th.scan ? `    <rect width="${w}" height="${h}" fill="url(#scan)"/>` : ""}
${th.sweep ? `    <rect class="sweep" x="0" y="0" width="${w}" height="110" fill="url(#sweepGrad)"/>` : ""}
${overlay}
  </g>
  <circle cx="22" cy="19" r="6" fill="${th.dots[0]}"/><circle cx="42" cy="19" r="6" fill="${th.dots[1]}"/><circle cx="62" cy="19" r="6" fill="${th.dots[2]}"/>
  <text x="${w / 2}" y="23" text-anchor="middle" class="title">${esc(title)}</text>
  ${border}
</svg>
`;
}

const shortPrompt = (th, x, y, cmd, host = "nightcity") =>
  `<text x="${x}" y="${y}" font-size="12.5"><tspan fill="${th.accent}" font-weight="700">${esc(host)}</tspan><tspan fill="${th.accent2}" font-weight="700"> ~</tspan><tspan fill="${th.mute}"> $ </tspan><tspan fill="${th.fg}">${esc(cmd)}</tspan></text>`;

const kv = (th, x, y, k, v, pad = 8) =>
  `<text x="${x}" y="${y}" font-size="12" xml:space="preserve"><tspan fill="${th.accent2}" font-weight="700">${esc(k.padEnd(pad))}</tspan><tspan fill="${th.mute}">: </tspan><tspan fill="${th.fg}">${esc(v)}</tspan></text>`;

function statusBar(th, w, h, left, right, rightPad = 14) {
  const y = h - 28;
  const lw = left.length * 7 + 18;
  return `    <rect x="0" y="${y}" width="${w}" height="28" fill="${th.bar}"/>
    <line x1="0" y1="${y}" x2="${w}" y2="${y}" stroke="${th.line}"/>
    <rect x="12" y="${y + 6}" width="${lw}" height="16" rx="2" fill="${th.accent}"/>
    <text x="${12 + lw / 2}" y="${y + 18}" text-anchor="middle" font-size="11" font-weight="700" fill="${th.onAccent}">${esc(left)}</text>
    <text x="${w - rightPad}" y="${y + 18}" text-anchor="end" font-size="11" fill="${th.dim}">${esc(right)}</text>`;
}

/** Auto-cycling tab set. Returns svg for tab bar + progress, css and per-panel delays. */
function tabSet({ th, x, y, w, names, slot = 4, cw = 7.2, tabFont = "" }) {
  const n = names.length;
  const T = n * slot;
  const end = r2(100 / n);
  const delays = names.map((_, i) => (i === 0 ? 0 : -(T - i * slot)));
  const rx = th === THEMES.clean ? 11 : 3;
  let cx = x;
  let svg = "";
  names.forEach((nm, i) => {
    const tw = nm.length * cw + 22;
    svg += `    <rect x="${cx}" y="${y}" width="${tw}" height="22" rx="${rx}" fill="${th.bar}" stroke="${th.line}"/>
    <text x="${cx + tw / 2}" y="${y + 15}" text-anchor="middle" font-size="12" fill="${th.dim}" ${tabFont}>${esc(nm)}</text>
    <g class="tabon" style="animation-delay:${delays[i]}s">
      <rect x="${cx}" y="${y}" width="${tw}" height="22" rx="${rx}" fill="${th.accent}"/>
      <text x="${cx + tw / 2}" y="${y + 15}" text-anchor="middle" font-size="12" font-weight="700" fill="${th.onAccent}" ${tabFont}>${esc(nm)}</text>
    </g>
`;
    cx += tw + 6;
  });
  svg += `    <rect x="${x}" y="${y + 28}" width="${w}" height="2" fill="${th.line}"/>
    <rect class="prog" x="${x}" y="${y + 28}" width="${w}" height="2" fill="${th.accent2}"/>
`;
  const panelKf = th.jitter
    ? `0% { opacity: 0; transform: translateX(-8px); }
        1.2% { opacity: 1; transform: translateX(5px); }
        2.4% { transform: translateX(-3px); }
        3.4% { transform: translateX(0); }`
    : `0% { opacity: 0; transform: translateY(5px); }
        3% { opacity: 1; transform: translateY(0); }`;
  const css = `
      .tabon, .panel, .grow { animation-duration: ${T}s; animation-iteration-count: infinite; }
      .tabon { opacity: 0; animation-name: tabon; animation-timing-function: linear; }
      .panel { opacity: 0; animation-name: panel; animation-timing-function: linear; }
      .grow { animation-name: grow; animation-timing-function: ease-out; }
      .fillbar { animation: fillbar ${T}s linear infinite; }
      .prog { animation: prog ${slot}s linear infinite; }
      .slice { opacity: 0; animation: slice ${slot}s steps(1, end) infinite; }
      @keyframes tabon { 0%, ${r2(end - 0.01)}% { opacity: 1; } ${end}%, 100% { opacity: 0; } }
      @keyframes panel {
        ${panelKf}
        ${r2(end - 1)}% { opacity: 1; transform: translate(0, 0); }
        ${end}%, 100% { opacity: 0; }
      }
      @keyframes grow { 0% { transform: scaleX(0); } ${r2(end * 0.25)}%, 100% { transform: scaleX(1); } }
      @keyframes fillbar { 0% { transform: scaleX(0.02); } ${r2(end - 1)}% { transform: scaleX(1); } ${end}%, 100% { transform: scaleX(0.02); } }
      @keyframes prog { 0% { transform: scaleX(0); } 100% { transform: scaleX(1); } }
      @keyframes slice {
        0% { opacity: 0.85; transform: translateX(-14px); }
        1.5% { opacity: 0.6; transform: translateX(10px); }
        3% { opacity: 0.8; transform: translateX(-4px); }
        4.5%, 100% { opacity: 0; transform: translateX(0); }
      }`;
  return { svg, css, delays };
}

const glitchSlices = (w, ys) =>
  ys.map(([y, hh, col]) => `    <rect class="slice" x="0" y="${y}" width="${w}" height="${hh}" fill="${col}"/>`).join("\n");

// ───────────────────────────── terminal.svg (fastfetch) [neon] ─────────────────────────────
const ER_LOGO = [
  "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⡇⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
  "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣀⣸⡇⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
  "⠀⠀⠀⣀⣀⣤⣤⣴⣶⣾⣿⣿⣿⡇⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
  "⠀⠈⢿⣿⣿⠿⠛⠛⠋⠉⠁⢨⣿⡇⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
  "⠀⠀⠀⠙⢿⣤⡀⠀⠀⠀⠀⢸⣿⠇⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
  "⠀⠀⠀⠀⠀⠙⢿⣦⡀⠀⠀⣼⣿⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
  "⠀⠀⠀⠀⠀⠀⠀⢉⣿⣶⡴⣿⣿⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
  "⠀⠀⠀⠀⠀⣠⣴⣿⠛⠁⠀⣿⣿⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
  "⠀⠀⣠⣴⣿⠿⠉⠀⠀⠀⢰⣿⣿⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
  "⠀⠀⠙⢿⣿⣄⡀⠀⠀⠀⢸⣿⣿⡆⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
  "⠀⠀⠀⠀⠉⠻⣿⣶⣤⡀⣸⣿⣿⡇⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
  "⠀⠀⠀⠀⠀⠀⠈⠻⢿⣿⣿⣿⣿⡇⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
  "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠙⢿⣿⣿⣷⣄⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
  "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢸⣿⣿⣿⣿⣿⣦⣄⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
  "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠘⣿⣿⡏⠙⠻⣿⣿⣷⣤⡀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
  "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣿⣿⡇⠀⠀⠀⠙⠿⣿⣿⣦⡀⠀⠀⠀⠀⠀⠀⠀",
  "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣿⣿⡇⠀⠀⠀⠀⠀⠈⢙⣿⣿⣶⡄⠀⠀⠀⠀⠀",
  "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢸⣿⡇⠀⠀⠀⠀⢀⣴⣿⣿⡿⠛⠁⠀⠀⠀⠀⠀",
  "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢸⣿⠃⠀⠀⣠⣾⣿⠿⠋⠁⠀⠀⠀⠀⠀⠀⠀⠀",
  "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢸⣿⠀⠀⠹⣿⣿⡁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
  "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠈⣿⠀⠀⠀⠈⠻⣿⣄⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
  "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣿⠀⠀⠀⠀⠀⠙⢟⣧⠀⠀⠀⠀⠀⠀⠀⠀⠀",
  "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣿⠀⠀⠀⠀⠀⠀⠀⠙⢷⣄⠀⠀⠀⠀⠀⠀⠀",
  "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠛⠀⠀⠀⠀⠀⠀⠀⠀⠀⠑⢧⡀⠀⠀⠀⠀⠀",
  "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠈⠳⡀⠀⠀⠀⠀",
];
const GLITCH_CHARS = ["▓", "▒", "░", "#", "%", "$", "@", "⣿", "⣶", "⠿"];

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const scramble = (line, seed) => {
  const rand = rng(seed);
  return [...line].map((ch) => (ch !== "⠀" && rand() < 0.45 ? GLITCH_CHARS[Math.floor(rand() * GLITCH_CHARS.length)] : ch)).join("");
};

function renderTerminal(s) {
  const th = THEMES.neon;
  const W = 880, H = 500;
  const now = nptNow();
  const logo = (cls, colorFn, lineFn) =>
    `  <g class="${cls}">\n${ER_LOGO.map((l, i) => `    <text x="24" y="${r2(88 + i * 14.5)}" fill="${colorFn(i)}" class="ascii" xml:space="preserve">${esc(lineFn(l, i))}</text>`).join("\n")}\n  </g>`;

  const rows = [
    ["Name", `${s.name} (${s.login})`],
    ["OS", "Windows 11 x86_64 // Night City"],
    ["Host", `${s.location} (UTC +05:45)`],
    ["Kernel", `NT 10.0 // uni-grind-${now.kernel}`],
    ["Uptime", uptime(s.createdAt)],
    ["CPU", `${s.repos} Public Repos (x86_64)`],
    ["GPU", `${s.stars} Stars Earned // Overclocked`],
    ["Memory", `${s.followers} Followers / ${s.following} Following`],
    ["Shell", `pwsh 7.4 (${s.langs.slice(0, 3).map((l) => l[0]).join(" / ")})`],
    ["Terminal", "Windows Terminal // neon theme"],
    ["Quirk", "Automating stuff out of pure laziness"],
    ["Playing", "Marvel Rivals / Cyberpunk 2077 / Deadlock"],
  ];
  const info = rows
    .map(([k, v], i) => `    <text x="340" y="${128 + i * 22}" class="info"><tspan fill="${th.accent2}" font-weight="700">${esc(k)}</tspan><tspan fill="${th.mute}">: </tspan><tspan fill="${th.fg}">${esc(v)}</tspan></text>`)
    .join("\n");
  const swatches = [th.bg0, th.accent3, th.good, th.accent, th.accent2, th.accent4, "#FF6B00", th.fg]
    .map((c, i) => `    <rect x="${340 + i * 28}" y="402" width="24" height="14" rx="2" fill="${c}"/>`)
    .join("\n");

  const css = `
      .prompt { font-size: 13.5px; }
      .ascii { font-size: 13px; font-weight: 700; }
      .header { font-size: 15px; font-weight: 700; }
      .info { font-size: 13px; }
      .meta { font-size: 11px; fill: ${th.mute}; }
      .logo-main { animation: mainFlicker 3.6s steps(1, end) infinite; }
      .logo-a { opacity: 0; animation: scrA 3.6s steps(1, end) infinite; }
      .logo-b { opacity: 0; animation: scrB 3.6s steps(1, end) infinite; }
      @keyframes mainFlicker { 0%, 84%, 92%, 100% { opacity: 1; } 85%, 91% { opacity: 0.25; } }
      @keyframes scrA { 0%, 84%, 88%, 100% { opacity: 0; transform: translate(0, 0); } 85%, 87% { opacity: 0.9; transform: translate(-3px, 0); } }
      @keyframes scrB { 0%, 88%, 92%, 100% { opacity: 0; transform: translate(0, 0); } 89%, 91% { opacity: 0.85; transform: translate(3px, 1px); } }`;

  const promptLine = (y, cmd = "") =>
    `  <text x="24" y="${y}" class="prompt"><tspan fill="${th.accent}" font-weight="700">${esc(s.login)}</tspan><tspan fill="${th.mute}">@</tspan><tspan fill="${th.accent2}" font-weight="700">nightcity</tspan><tspan fill="${th.mute}">:~$</tspan>${cmd ? ` <tspan fill="${th.fg}">${esc(cmd)}</tspan>` : ""}</text>`;

  const body = `${promptLine(64, "fastfetch --logo edgerunners")}
${logo("logo-a", () => th.accent2, (l, i) => scramble(l, 100 + i))}
${logo("logo-b", () => th.accent3, (l, i) => scramble(l, 200 + i))}
  <g filter="url(#glow)">
${logo("logo-main", (i) => (i < 13 ? th.accent : th.accent2), (l) => l)}
  </g>
  <text x="340" y="96" class="header"><tspan fill="${th.accent}">${esc(s.login)}</tspan><tspan fill="${th.mute}">@</tspan><tspan fill="${th.accent3}">nightcity</tspan></text>
  <text x="340" y="110" class="info" fill="${th.line}">─────────────────────────────</text>
${info}
${swatches}
${promptLine(476)}
  <rect x="228" y="463" width="9" height="16" fill="${th.accent}" class="cursor"/>
  <text x="856" y="476" text-anchor="end" class="meta">sync: ${esc(now.stamp)}</text>`;

  return windowSvg({ th, w: W, h: H, title: `${s.login}@nightcity: ~ — fastfetch`, label: `${s.login} fastfetch terminal`, css, body });
}

// ───────────────────────────── cards/about.svg [clean] ─────────────────────────────
function renderAbout(s) {
  const th = THEMES.clean;
  const W = 440, H = 300;
  const t = tabSet({ th, x: 16, y: 48, w: W - 32, names: ["whoami", "what_i_do", "stack"] });
  const [d0, d1, d2] = t.delays;
  const barCols = [th.accent, th.accent2, th.accent3, th.accent4];

  const stackRows = s.langs
    .map(([lang, pct], i) => {
      const y = 130 + i * 24;
      return `      <text x="20" y="${y}" font-size="12" fill="${th.fg}">${esc(lang)}</text>
      <rect x="128" y="${y - 8}" width="230" height="7" rx="3.5" fill="${th.track}"/>
      <rect class="grow" style="animation-delay:${d2}s" x="128" y="${y - 8}" width="${r2((230 * pct) / 100)}" height="7" rx="3.5" fill="${barCols[i % 4]}"/>
      <text x="368" y="${y}" font-size="12" fill="${th.dim}">${pct}%</text>`;
    })
    .join("\n");

  const body = `${t.svg}
    <g class="panel" style="animation-delay:${d0}s">
      <text x="20" y="106" class="tf" font-size="20" font-weight="600" fill="${th.fg}">${esc(s.name)}</text>
      <text x="20" y="126" class="tf" font-size="12.5" fill="${th.accent}">@${esc(s.login)} · ${esc(s.location)}</text>
      <line x1="20" y1="140" x2="${W - 20}" y2="140" stroke="${th.line}"/>
      ${kv(th, 20, 162, "role", "uni student / tinkerer", 6)}
      ${kv(th, 20, 184, "motto", "build it. break it. fix it.", 6)}
      ${kv(th, 20, 206, "quirk", "automates stuff out of laziness", 6)}
      <text x="20" y="240" class="tf" font-size="12" font-style="italic" fill="${th.mute}">welcome to my little corner of github.</text>
    </g>
    <g class="panel" style="animation-delay:${d1}s">
      <text x="20" y="104" class="tf" font-size="13" font-weight="600" fill="${th.dim}">WHAT I DO</text>
${[
  "build random projects I think are cool",
  "automate boring / repetitive stuff",
  "web dev, UI/UX & full-stack experiments",
  "build things that didn't need to exist",
]
  .map((txt, i) => `      <circle cx="26" cy="${126 + i * 26}" r="3" fill="${barCols[i]}"/>
      <text x="38" y="${130 + i * 26}" font-size="12.5" class="tf" fill="${th.fg}">${esc(txt)}</text>`)
  .join("\n")}
      <text x="20" y="240" class="tf" font-size="12" font-style="italic" fill="${th.mute}">mostly for fun. occasionally useful.</text>
    </g>
    <g class="panel" style="animation-delay:${d2}s">
      <text x="20" y="104" class="tf" font-size="13" font-weight="600" fill="${th.dim}">STACK · BY REPO USAGE</text>
${stackRows}
      <text x="20" y="240" font-size="12"><tspan fill="${th.accent2}" font-weight="700">tools</tspan><tspan fill="${th.mute}">: </tspan><tspan fill="${th.fg}">VS Code · Git · Windows Terminal</tspan></text>
    </g>
${statusBar(th, W, H, "about", "auto-switching tabs")}`;

  return windowSvg({ th, w: W, h: H, title: "about — readme", label: "About me: whoami, what I do, stack", css: t.css, body });
}

// ───────────────────────────── cards/htop.svg [neon] ─────────────────────────────
function renderHtop() {
  const th = THEMES.neon;
  const W = 440, H = 300;
  const meters = [
    ["uni", 0.78, 0.97, 2.3, "deadlines"],
    ["code", 0.35, 0.82, 1.7, "side quests"],
    ["games", 0.5, 0.9, 2.9, "one more match"],
    ["sleep", 0.04, 0.2, 3.7, "critical"],
  ];
  const meterSvg = meters
    .map(([name, , , , note], i) => {
      const y = 60 + i * 18;
      return `    <text x="18" y="${y}" font-size="11.5" font-weight="700" fill="${th.accent2}">${name}</text>
    <text x="66" y="${y}" font-size="11.5" fill="${th.fg}">[</text>
    <rect x="76" y="${y - 9}" width="210" height="10" fill="${th.track}"/>
    <rect class="meter m${i}" x="76" y="${y - 9}" width="210" height="10" fill="url(#heat)"/>
    <text x="290" y="${y}" font-size="11.5" fill="${th.fg}">]</text>
    <text x="304" y="${y}" font-size="11" fill="${th.dim}">${esc(note)}</text>`;
    })
    .join("\n");

  const procs = [
    ["1337", "R", th.good, "97.3", "uni-assignments.service", "surviving semester deadlines"],
    ["2077", "S", th.accent, "42.0", "side-quests.daemon", "got some plans cooking"],
    ["4242", "D", th.accent3, " 8.1", "cyberware-overclock", "needs more RAM (and coffee)"],
    ["0451", "R", th.good, "99.9", "coffee.exe", "critical dependency. do not kill."],
  ];
  const rowY = (i) => 182 + i * 20;
  const procSvg = procs
    .map(([pid, st, stc, cpu, cmd]) => pid && `    <text y="${0}" font-size="11.5" xml:space="preserve"><tspan x="18" fill="${th.dim}">${pid}</tspan><tspan x="62" fill="${th.fg}">saurav</tspan><tspan x="124" fill="${stc}" font-weight="700">${st}</tspan><tspan x="150" fill="${th.fg}">${cpu}</tspan><tspan x="200" fill="${th.accent2}">${esc(cmd)}</tspan></text>`)
    .map((txt, i) => txt.replace('y="0"', `y="${rowY(i)}"`))
    .join("\n");
  const notes = procs
    .map((p, i) => `    <text class="note" style="animation-delay:${i === 0 ? 0 : -(8 - i * 2)}s" x="18" y="${rowY(4) + 2}" font-size="11.5"><tspan fill="${th.accent}" font-weight="700">&gt; ${p[0]}</tspan><tspan fill="${th.fg}"> ${esc(p[5])}</tspan></text>`)
    .join("\n");

  const fkeys = [["F1", "Help"], ["F2", "Setup"], ["F3", "Search"], ["F5", "Tree"], ["F9", "Kill"], ["F10", "Quit"]];
  const fy = H - 28;
  const fkeySvg = fkeys
    .map(([k, l], i) => {
      const x = 10 + i * 71;
      return `    <text x="${x}" y="${fy + 18}" font-size="11" font-weight="700" fill="${th.fg}">${k}</text>
    <rect x="${x + 22}" y="${fy + 6}" width="44" height="16" fill="${th.accent2}"/>
    <text x="${x + 44}" y="${fy + 18}" text-anchor="middle" font-size="11" fill="${th.bg0}">${l}</text>`;
    })
    .join("\n");

  const css = `
${meters.map(([, a, b, d], i) => `      .m${i} { animation: m${i} ${d}s ease-in-out infinite alternate; }
      @keyframes m${i} { 0% { transform: scaleX(${a}); } 35% { transform: scaleX(${r2((a + b) / 2 + 0.05)}); } 60% { transform: scaleX(${r2(a + 0.05)}); } 100% { transform: scaleX(${b}); } }`).join("\n")}
      .sel { animation: sel 8s steps(1, end) infinite; }
      @keyframes sel { 0% { transform: translateY(0); } 25% { transform: translateY(20px); } 50% { transform: translateY(40px); } 75% { transform: translateY(60px); } }
      .note { opacity: 0; animation: note 8s linear infinite; }
      @keyframes note { 0% { opacity: 0; } 1% { opacity: 1; } 24.9% { opacity: 1; } 25%, 100% { opacity: 0; } }
      .load { animation: load 1.3s steps(1, end) infinite; }
      @keyframes load { 0%, 100% { fill: ${th.good}; } 50% { fill: ${th.accent}; } }`;

  const body = `${meterSvg}
    <text x="18" y="146" font-size="11.5"><tspan fill="${th.accent2}" font-weight="700">Tasks</tspan><tspan fill="${th.fg}">: 4, </tspan><tspan class="load" font-weight="700">2 running</tspan><tspan fill="${th.accent2}" font-weight="700">   Load</tspan><tspan fill="${th.fg}">: 20.77 13.37 4.20</tspan></text>
    <rect x="0" y="154" width="${W}" height="18" fill="${th.good}"/>
    <text y="167" font-size="11.5" font-weight="700" fill="${th.bg0}" xml:space="preserve"><tspan x="18">PID</tspan><tspan x="62">USER</tspan><tspan x="124">S</tspan><tspan x="150">CPU%</tspan><tspan x="200">COMMAND</tspan></text>
    <g class="sel">
      <rect x="0" y="${rowY(0) - 14}" width="${W}" height="19" fill="${th.accent}" opacity="0.16"/>
      <rect x="0" y="${rowY(0) - 14}" width="4" height="19" fill="${th.accent}"/>
    </g>
${procSvg}
    <line x1="14" y1="${rowY(4) - 14}" x2="${W - 14}" y2="${rowY(4) - 14}" stroke="${th.line}" stroke-dasharray="3 3"/>
${notes}
    <rect x="0" y="${fy}" width="${W}" height="28" fill="${th.bar}"/>
    <line x1="0" y1="${fy}" x2="${W}" y2="${fy}" stroke="${th.line}"/>
${fkeySvg}`;

  return windowSvg({ th, w: W, h: H, title: "htop — nightcity", label: "htop: what I'm currently running", css, body });
}

// ───────────────────────────── cards/games.svg [frontier western] ─────────────────────────────
function renderGames() {
  const th = THEMES.frontier;
  const W = 440, H = 300;
  const games = [
    { tab: "MARVEL RIVALS", genre: "6v6 hero shooter", status: "\"one more match\" (said 3h ago)", bounty: "$3,000 & my sleep schedule" },
    { tab: "CYBERPUNK 2077", genre: "open-world RPG", status: "chooming around night city", bounty: "500k eddies, dead or chromed" },
    { tab: "DEADLOCK", genre: "hero shooter x MOBA", status: "farming souls, dodging ults", bounty: "one (1) clean lane" },
  ];
  const t = tabSet({ th, x: 16, y: 48, w: W - 32, names: games.map((g) => g.tab), cw: 7.6, tabFont: `class="tf" letter-spacing="0.5"` });

  const ornament = (y) => `<g fill="${th.fg}" opacity="0.7">
        <line x1="60" y1="${y}" x2="190" y2="${y}" stroke="${th.fg}" stroke-width="1"/>
        <path d="M220 ${y - 5} L225 ${y} L220 ${y + 5} L215 ${y} Z"/>
        <line x1="250" y1="${y}" x2="380" y2="${y}" stroke="${th.fg}" stroke-width="1"/>
      </g>`;

  const panels = games
    .map((g, i) => {
      const d = t.delays[i];
      return `    <g class="panel" style="animation-delay:${d}s">
      <text x="${W / 2}" y="100" text-anchor="middle" class="tf" font-size="11" letter-spacing="4" fill="${th.mute}">★ NOW RIDING WITH ★</text>
      <text x="${W / 2}" y="134" text-anchor="middle" class="tf" font-size="28" font-weight="900" letter-spacing="2" fill="${th.accent}">${esc(g.tab)}</text>
      ${ornament(148)}
      <text x="40" y="172" font-size="13" fill="${th.fg}"><tspan font-weight="700" font-variant="small-caps">Genre</tspan><tspan fill="${th.mute}"> — </tspan><tspan font-style="italic">${esc(g.genre)}</tspan></text>
      <text x="40" y="194" font-size="13" fill="${th.fg}"><tspan font-weight="700" font-variant="small-caps">Last Seen</tspan><tspan fill="${th.mute}"> — </tspan><tspan font-style="italic">${esc(g.status)}</tspan></text>
      <text x="40" y="216" font-size="13" fill="${th.fg}"><tspan font-weight="700" font-variant="small-caps">Reward</tspan><tspan fill="${th.mute}"> — </tspan><tspan font-style="italic" fill="${th.accent}">${esc(g.bounty)}</tspan></text>
      <text x="40" y="244" class="tf" font-size="11" letter-spacing="2" fill="${th.dim}">SESSION</text>
      <rect x="110" y="235" width="290" height="10" fill="none" stroke="${th.fg}" stroke-width="1"/>
      <rect class="fillbar" style="animation-delay:${d}s" x="112" y="237" width="286" height="6" fill="${th.accent}"/>
    </g>`;
    })
    .join("\n");

  const defs = `    <radialGradient id="vignette" cx="50%" cy="50%" r="70%">
      <stop offset="60%" stop-color="#3A2414" stop-opacity="0"/><stop offset="100%" stop-color="#3A2414" stop-opacity="0.38"/>
    </radialGradient>
    <pattern id="grain" width="7" height="7" patternUnits="userSpaceOnUse">
      <circle cx="1" cy="2" r="0.6" fill="#3A2414" opacity="0.18"/><circle cx="5" cy="5" r="0.5" fill="#3A2414" opacity="0.12"/>
    </pattern>`;

  const specks = [[70, 90], [380, 120], [150, 230], [300, 200], [410, 250], [40, 210]]
    .map(([x, y], i) => `    <circle class="speck sp${i % 3}" cx="${x}" cy="${y}" r="${1 + (i % 2)}" fill="#2A180C"/>`)
    .join("\n");

  const css = `${t.css}
      .flicker { animation: flicker 0.18s steps(2, end) infinite; }
      @keyframes flicker { 0% { opacity: 0.0; } 100% { opacity: 0.05; } }
      .speck { opacity: 0; }
      .sp0 { animation: speck 1.9s steps(1, end) infinite; }
      .sp1 { animation: speck 2.7s steps(1, end) infinite; }
      .sp2 { animation: speck 3.3s steps(1, end) infinite; }
      @keyframes speck { 0%, 92% { opacity: 0; } 93%, 96% { opacity: 0.7; } 97%, 100% { opacity: 0; } }`;

  const body = `${t.svg}
${panels}
    <rect x="0" y="${H - 28}" width="${W}" height="28" fill="${th.bar}"/>
    <line x1="0" y1="${H - 28}" x2="${W}" y2="${H - 28}" stroke="${th.line}"/>
    <text x="${W / 2}" y="${H - 10}" text-anchor="middle" class="tf" font-size="11" letter-spacing="3" fill="${th.fg}">★ EST. NIGHT CITY ★ GG, NO RE ★</text>`;

  const overlay = `    <rect width="${W}" height="${H}" fill="url(#grain)"/>
    <rect width="${W}" height="${H}" fill="url(#vignette)"/>
${specks}
    <rect class="flicker" width="${W}" height="${H}" fill="#2A180C"/>`;

  return windowSvg({ th, w: W, h: H, title: "~/games — now_playing", label: "Now playing: Marvel Rivals, Cyberpunk 2077, Deadlock", css, body, defs, overlay });
}

// ───────────────────────────── cards/lore.svg [ink & steel] ─────────────────────────────
function renderLore() {
  const th = THEMES.ink;
  const W = 440, H = 300, T = 15;
  const levels = { INFO: [th.accent2, "報"], WARN: [th.accent, "警"], DEBUG: [th.dim, "調"], ERROR: [th.accent3, "斬"] };
  const lines = [
    ["INFO", "loading edgerunners.aesthetic ... ok"],
    ["WARN", "still not over edgerunners. never will"],
    ["INFO", "brainrot: action RPGs, indie gems, OSTs"],
    ["DEBUG", "skill_tree.respec() called (4th time)"],
    ["WARN", "side_quest: automating a 5-min task"],
    ["INFO", "ETA for said automation: 4 hours"],
    ["INFO", "modding the game before playing it"],
    ["ERROR", "sleep.service: uni deadline detected"],
  ];
  let css = "";
  const appear = lines.map((_, i) => r2(((0.6 + i * 1.35) / T) * 100));
  const svgLines = lines
    .map(([lvl, msg], i) => {
      const y = 92 + i * 21;
      css += `      .l${i} { opacity: 0; animation: l${i} ${T}s steps(1, end) infinite; }
      @keyframes l${i} { 0% { opacity: 0; } ${appear[i]}% { opacity: 1; } 94% { opacity: 0; } }\n`;
      const [col, kanji] = levels[lvl];
      const ts = `13:37:${String(1 + i * 2).padStart(2, "0")}`;
      return `    <g class="l${i}">
      <text y="${y}" font-size="10.5" xml:space="preserve"><tspan x="18" fill="${th.mute}">${ts}</tspan><tspan x="76" class="tf" font-size="12" fill="${col}" font-weight="700">${kanji}</tspan><tspan x="92" fill="${col}" font-weight="700">${lvl}</tspan><tspan x="136" fill="${th.fg}">${esc(msg)}</tspan></text>
    </g>`;
    })
    .join("\n");
  css += `      .walk { animation: walk ${T}s steps(1, end) infinite; }
      @keyframes walk { 0% { transform: translateY(0); } ${appear.map((p, i) => `${p}% { transform: translateY(${(i + 1) * 21}px); }`).join(" ")} 94% { transform: translateY(0); } }\n`;

  // drifting petals
  const petals = [
    [380, 9, 0], [300, 12, -4], [420, 10, -7], [200, 13, -2], [340, 11, -9], [120, 14, -5],
  ];
  const petalSvg = petals
    .map((_, i) => `    <g class="petal pt${i}"><ellipse cx="0" cy="0" rx="4.5" ry="2.6" fill="#E8A0A8" opacity="0.75"/></g>`)
    .join("\n");
  css += petals
    .map(([x, d, delay], i) => `      .pt${i} { animation: pt${i} ${d}s linear ${delay}s infinite; }
      @keyframes pt${i} { 0% { transform: translate(${x}px, 30px) rotate(0deg); } 50% { transform: translate(${x - 40}px, ${H / 2}px) rotate(200deg); } 100% { transform: translate(${x - 90}px, ${H + 10}px) rotate(400deg); } }`)
    .join("\n");
  css += `
      .seal { animation: seal 15s steps(1, end) infinite; }
      @keyframes seal { 0%, 85% { opacity: 0.35; } 86%, 94% { opacity: 1; } 95%, 100% { opacity: 0.35; } }`;

  const enso = `    <path d="M 392 150 A 62 62 0 1 1 352 92" fill="none" stroke="${th.fg}" stroke-width="9" stroke-linecap="round" opacity="0.06"/>
    <text x="414" y="70" class="tf" font-size="22" fill="${th.accent}" opacity="0.22" writing-mode="tb">伝説</text>`;

  const fy = H - 28;
  const body = `${enso}
    <text x="18" y="64" font-size="12.5"><tspan class="tf" fill="${th.accent}" font-weight="700">道</tspan><tspan fill="${th.accent2}" font-weight="700"> ~</tspan><tspan fill="${th.mute}"> $ </tspan><tspan fill="${th.fg}">tail -f ~/games/lore.log</tspan></text>
${svgLines}
    <g class="walk"><rect class="cursor" x="18" y="${92 - 10}" width="7" height="12" fill="${th.accent}"/></g>
${petalSvg}
    <rect x="0" y="${fy}" width="${W}" height="28" fill="${th.bar}"/>
    <path d="M 14 ${fy + 1} Q 120 ${fy - 2} 230 ${fy + 1} T ${W - 14} ${fy}" stroke="${th.accent}" stroke-width="1.5" fill="none" opacity="0.7"/>
    <text x="16" y="${fy + 18}" font-size="11"><tspan class="tf" fill="${th.accent}" font-weight="700">巻物</tspan><tspan fill="${th.fg}"> lore.log</tspan><tspan fill="${th.mute}">  // following, ctrl+c to escape</tspan></text>
    <g class="seal">
      <rect x="${W - 36}" y="${fy + 4}" width="20" height="20" rx="2" fill="${th.accent}"/>
      <text x="${W - 26}" y="${fy + 19}" text-anchor="middle" class="tf" font-size="14" font-weight="700" fill="${th.onAccent}">侍</text>
    </g>`;

  return windowSvg({ th, w: W, h: H, title: "lore.log — 伝説", label: "lore.log: Edgerunners, gaming brainrot and side-quest syndrome", css, body });
}

// ───────────────────────────── cards/footer.svg [neon] ─────────────────────────────
function renderFooter(s) {
  const th = THEMES.neon;
  const W = 880, H = 130, CW = 7.8, T = 10;
  const pre = `${s.login}@nightcity:~$ `;
  const cmd = `echo "Thanks for stopping by — feel free to look around."`;
  const total = pre.length + cmd.length;
  const x0 = 24;
  const typeStart = 0.05, typeEnd = 0.45, holdEnd = 0.95;
  const vals = [], times = [];
  for (let i = 0; i <= cmd.length; i++) {
    vals.push(r2((pre.length + i) * CW));
    times.push(typeStart + ((typeEnd - typeStart) * i) / cmd.length);
  }
  const widthVals = [r2(pre.length * CW), ...vals, 0].join(";");
  const keyTimes = [0, ...times, holdEnd].map((v) => v.toFixed(4)).join(";");
  const curVals = [r2(x0 + pre.length * CW), ...vals.map((v) => r2(x0 + v)), r2(x0 + pre.length * CW)].join(";");

  const css = `
      .out { opacity: 0; animation: out ${T}s steps(1, end) infinite; }
      .typing { animation: typing ${T}s steps(1, end) infinite; }
      @keyframes out { 0% { opacity: 0; } 47% { opacity: 1; } 95% { opacity: 0; } }
      @keyframes typing { 0% { opacity: 1; } 47% { opacity: 0; } 95% { opacity: 1; } }`;

  const body = `    <clipPath id="typeClip"><rect x="${x0}" y="46" width="${r2(pre.length * CW)}" height="22">
      <animate attributeName="width" values="${widthVals}" keyTimes="${keyTimes}" dur="${T}s" calcMode="discrete" repeatCount="indefinite"/>
    </rect></clipPath>
    <g clip-path="url(#typeClip)">
      <text x="${x0}" y="62" font-size="13" textLength="${r2(total * CW)}" lengthAdjust="spacingAndGlyphs" xml:space="preserve"><tspan fill="${th.accent}" font-weight="700">${esc(s.login)}</tspan><tspan fill="${th.mute}">@</tspan><tspan fill="${th.accent2}" font-weight="700">nightcity</tspan><tspan fill="${th.mute}">:~$ </tspan><tspan fill="${th.fg}">${esc(cmd)}</tspan></text>
    </g>
    <g class="typing"><rect x="${r2(x0 + pre.length * CW)}" y="50" width="8" height="15" fill="${th.accent}">
      <animate attributeName="x" values="${curVals}" keyTimes="${keyTimes}" dur="${T}s" calcMode="discrete" repeatCount="indefinite"/>
    </rect></g>
    <g class="out">
      <text x="${x0}" y="86" font-size="13" fill="${th.accent2}" filter="url(#glow)">Thanks for stopping by — feel free to look around.</text>
      <text x="${x0}" y="110" font-size="13"><tspan fill="${th.accent}" font-weight="700">${esc(s.login)}</tspan><tspan fill="${th.mute}">@</tspan><tspan fill="${th.accent2}" font-weight="700">nightcity</tspan><tspan fill="${th.mute}">:~$ </tspan><tspan fill="${th.fg}">exit 0</tspan></text>
    </g>
    <text x="${W - 24}" y="110" text-anchor="end" font-size="11" fill="${th.mute}">built with terminal energy in night city (lalitpur, np)</text>`;

  return windowSvg({ th, w: W, h: H, title: `${s.login}@nightcity: ~ — logout`, label: "Thanks for stopping by — feel free to look around.", css, body });
}

// ───────────────────────────── main ─────────────────────────────
const stats = await getStats();
mkdirSync(join(ROOT, "cards"), { recursive: true });
const out = {
  "terminal.svg": renderTerminal(stats),
  "cards/about.svg": renderAbout(stats),
  "cards/htop.svg": renderHtop(stats),
  "cards/games.svg": renderGames(stats),
  "cards/lore.svg": renderLore(stats),
  "cards/footer.svg": renderFooter(stats),
};
for (const [file, svg] of Object.entries(out)) writeFileSync(join(ROOT, file), svg, "utf8");
console.log(`Generated ${Object.keys(out).length} SVGs for ${stats.login}: ${stats.repos} repos, ${stats.stars} stars, langs=${stats.langs.map((l) => l.join(":")).join(", ")}`);
