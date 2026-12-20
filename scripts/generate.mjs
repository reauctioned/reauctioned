#!/usr/bin/env node
/**
 * Generates the animated GitHub profile SVGs:
 *   terminal.svg              – fastfetch terminal (Braille ER logo + live stats)
 *   cards/games.svg           – 6-game auto-switching card (each game has its own full-page theme)
 *   cards/about.svg           – Formula 1 Pit Wall / Telemetry card (DRIVER / TELEMETRY / GARAGE)
 *   cards/htop.svg            – chamfered Cyberpunk Netrunner HUD telemetry
 *   cards/lore.svg            – Samurai sumi-e chronicle w/ recent GitHub repos + lore
 *   cards/sprite_left.svg     – animated Pixel Spider-Man + Pikachu in negative space
 *   cards/sprite_right_top.svg– animated Pixel Gengar floating in top-right negative space
 *   cards/sprite_right_mid.svg– animated Pixel Ferrari F1 car zooming across track
 *   cards/footer.svg          – compact typewriter sign-off
 * Zero dependencies (Node 18+). Run: node scripts/generate.mjs
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const USER = process.env.GITHUB_USERNAME || "reauctioned";
const TOKEN = process.env.GITHUB_TOKEN || "";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const r2 = (n) => Math.round(n * 100) / 100;
const trunc = (s, n) => (s && s.length > n ? `${s.slice(0, n - 1)}…` : s || "");
const MONO = `'JetBrains Mono','Fira Code','Cascadia Code',Consolas,'DejaVu Sans Mono',monospace`;
const SANS = `'Segoe UI','Inter',-apple-system,'Helvetica Neue',Arial,sans-serif`;
const SERIF = `Georgia,'Times New Roman',serif`;
const SLAB = `Rockwell,'Rockwell Extra Bold','Roboto Slab',Georgia,serif`;

const C = {
  yellow: "#FCEE09", cyan: "#00F0FF", red: "#FF003C", green: "#00FF9C",
  purple: "#BD00FF", orange: "#FF6B00", fg: "#E6EDF3", dim: "#8B949E",
  mute: "#6E7681", line: "#30363D", bar: "#161B22", bg0: "#0B0E14", bg1: "#111622",
};

// ───────────────────────────── stats ─────────────────────────────
const DEFAULTS = {
  name: "Saurav Khatri", login: USER, repos: 26, followers: 19, following: 23, stars: 82,
  commits7d: 14,
  location: "Lalitpur, Nepal", createdAt: null,
  langs: [["JavaScript", 65], ["Python", 20], ["QML", 5], ["CSS", 5]],
  recentRepos: [
    { name: "relaython", lang: "JavaScript", stars: 1 },
    { name: "techspire-python", lang: "Python", stars: 0 },
    { name: "tehcspire-classworks", lang: "Misc", stars: 0 },
    { name: "F1-Tracker-Live-Formula-1-Telemetry", lang: "JavaScript", stars: 49 },
  ],
  topRepos: [
    { name: "F1-Tracker-Live-Formula-1-Telemetry", lang: "JavaScript", stars: 49, desc: "Real-time F1 telemetry tracker" },
    { name: "Meme-Gen", lang: "JavaScript", stars: 5, desc: "Interactive meme generator in React" },
    { name: "hyprlandDotfiles", lang: "QML", stars: 3, desc: "Custom Hyprland desktop dotfiles" },
  ],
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
  const repos = await gh(`/users/${USER}/repos?per_page=100&type=owner&sort=pushed`);
  if (Array.isArray(repos)) {
    s.stars = repos.reduce((a, r) => a + (r.stargazers_count || 0), 0);
    const counts = {};
    for (const r of repos) if (r.language && !r.fork) counts[r.language] = (counts[r.language] || 0) + 1;
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 4);
    if (top.length) s.langs = top.map(([l, c]) => [l, Math.round((c / total) * 100)]);
    const recent = repos
      .filter((r) => !r.fork && r.name !== USER)
      .slice(0, 4)
      .map((r) => ({ name: r.name, lang: r.language || "Misc", stars: r.stargazers_count || 0 }));
    if (recent.length) s.recentRepos = recent;
    const topRepos = repos
      .filter((r) => !r.fork && r.name !== USER)
      .sort((a, b) => (b.stargazers_count || 0) - (a.stargazers_count || 0))
      .slice(0, 3)
      .map((r) => ({
        name: r.name,
        lang: r.language || "Misc",
        stars: r.stargazers_count || 0,
        desc: r.description || "Check out this repository",
      }));
    if (topRepos.length) s.topRepos = topRepos;
  }
  const events = await gh(`/users/${USER}/events/public?per_page=100`);
  if (Array.isArray(events)) {
    const weekAgo = Date.now() - 7 * 86400000;
    let commits = 0;
    for (const ev of events) {
      if (new Date(ev.created_at).getTime() >= weekAgo) {
        if (ev.type === "PushEvent") commits += ev.payload?.size || ev.payload?.commits?.length || 1;
        else if (ev.type === "CreateEvent" || ev.type === "PullRequestEvent") commits += 1;
      }
    }
    s.commits7d = commits;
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

function imgB64(filename) {
  try {
    const ext = filename.endsWith(".gif") ? "gif" : filename.endsWith(".png") ? "png" : "jpeg";
    const buf = readFileSync(join(ROOT, "assets", filename));
    return `data:image/${ext};base64,${buf.toString("base64")}`;
  } catch {
    return "";
  }
}

// ───────────────────────────── terminal.svg (fastfetch) ─────────────────────────────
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
  const W = 880, H = 500;
  const now = nptNow();
  const logo = (cls, colorFn, lineFn) =>
    `  <g class="${cls}">\n${ER_LOGO.map((l, i) => `    <text x="24" y="${r2(88 + i * 14.5)}" fill="${colorFn(i)}" class="ascii" xml:space="preserve">${esc(lineFn(l, i))}</text>`).join("\n")}\n  </g>`;

  const rows = [
    ["Name", `${s.name} (${s.login})`],
    ["OS", "Arch Linux x86_64 // Hyprland"],
    ["Host", `${s.location} (UTC +05:45)`],
    ["Kernel", `Linux 6.12 // Comp Sci (${now.kernel})`],
    ["Uptime", uptime(s.createdAt)],
    ["CPU", `${s.repos} Public Repos (x86_64)`],
    ["GPU", `${s.stars} Stars Earned // Overclocked`],
    ["Memory", `${s.followers} Followers / ${s.following} Following`],
    ["Shell", `zsh 5.9 (${s.langs.slice(0, 3).map((l) => l[0]).join(" / ")})`],
    ["Terminal", "kitty // Night City"],
    ["Quirk", "Automating stuff out of pure laziness"],
    ["Listening", "Oasis - Don't Look Back in Anger"],
  ];
  const info = rows
    .map(([k, v], i) => `    <text x="340" y="${128 + i * 22}" class="info"><tspan fill="${C.cyan}" font-weight="700">${esc(k)}</tspan><tspan fill="${C.mute}">: </tspan><tspan fill="${C.fg}">${esc(v)}</tspan></text>`)
    .join("\n");

  // Independent random-time micro-glitches on specific text chunks (never all at once)
  const textGlitches = [
    { cls: "tg0", x: 340, y: 96, txt: `${s.login}@nightcity`, clsName: "header", col: C.cyan },
    { cls: "tg1", x: 340, y: 150, txt: "OS: Arch Linux x86_64 // Hyprland", clsName: "info", col: C.red },
    { cls: "tg2", x: 340, y: 194, txt: `Kernel: Linux 6.12 // Comp Sci (${now.kernel})`, clsName: "info", col: C.cyan },
    { cls: "tg3", x: 340, y: 348, txt: "Quirk: Automating stuff out of pure laziness", clsName: "info", col: C.red },
    { cls: "tg4", x: 340, y: 370, txt: "Listening: Oasis - Don't Look Back in Anger", clsName: "info", col: C.yellow },
  ];
  const glitchOverlay = textGlitches
    .map((g) => `  <text x="${g.x}" y="${g.y}" class="${g.clsName} ${g.cls}" fill="${g.col}">${esc(g.txt)}</text>`)
    .join("\n");

  const swatches = [C.bg0, C.red, C.green, C.yellow, C.cyan, C.purple, C.orange, C.fg]
    .map((c, i) => `    <rect x="${340 + i * 28}" y="402" width="24" height="14" rx="2" fill="${c}"/>`)
    .join("\n");
  const promptLine = (y, cmd = "") =>
    `  <text x="24" y="${y}" class="prompt"><tspan fill="${C.yellow}" font-weight="700">${esc(s.login)}</tspan><tspan fill="${C.mute}">@</tspan><tspan fill="${C.cyan}" font-weight="700">nightcity</tspan><tspan fill="${C.mute}">:~$</tspan>${cmd ? ` <tspan fill="${C.fg}">${esc(cmd)}</tspan>` : ""}</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(s.login)} fastfetch terminal">
  <defs>
    <linearGradient id="border" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${C.yellow}"/><stop offset="50%" stop-color="${C.cyan}"/><stop offset="100%" stop-color="${C.red}"/>
    </linearGradient>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${C.bg0}"/><stop offset="100%" stop-color="${C.bg1}"/>
    </linearGradient>
    <filter id="glow" x="-10%" y="-10%" width="120%" height="120%">
      <feGaussianBlur stdDeviation="1.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <style>
      text { font-family: ${MONO}; }
      .title { font-size: 12px; fill: ${C.dim}; }
      .prompt { font-size: 13.5px; }
      .ascii { font-size: 13px; font-weight: 700; }
      .header { font-size: 15px; font-weight: 700; }
      .info { font-size: 13px; }
      .meta { font-size: 11px; fill: ${C.mute}; }
      .cursor { animation: blink 1.1s steps(1, end) infinite; }
      .logo-main { animation: mainFlicker 3.6s steps(1, end) infinite; }
      .logo-a { opacity: 0; animation: scrA 3.6s steps(1, end) infinite; }
      .logo-b { opacity: 0; animation: scrB 3.6s steps(1, end) infinite; }
      .tg0 { opacity: 0; animation: tgA 4.3s steps(1, end) -1.2s infinite; }
      .tg1 { opacity: 0; animation: tgB 5.9s steps(1, end) -3.4s infinite; }
      .tg2 { opacity: 0; animation: tgA 7.1s steps(1, end) -0.7s infinite; }
      .tg3 { opacity: 0; animation: tgB 6.7s steps(1, end) -4.9s infinite; }
      .tg4 { opacity: 0; animation: tgA 8.3s steps(1, end) -2.1s infinite; }
      .eq1 { transform-box: fill-box; transform-origin: 50% 100%; animation: eq 0.7s steps(3, end) infinite alternate; }
      .eq2 { transform-box: fill-box; transform-origin: 50% 100%; animation: eq 0.55s steps(3, end) -0.2s infinite alternate; }
      .eq3 { transform-box: fill-box; transform-origin: 50% 100%; animation: eq 0.85s steps(3, end) -0.5s infinite alternate; }
      .eq4 { transform-box: fill-box; transform-origin: 50% 100%; animation: eq 0.65s steps(3, end) -0.3s infinite alternate; }
      @keyframes blink { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }
      @keyframes mainFlicker { 0%, 84%, 92%, 100% { opacity: 1; } 85%, 91% { opacity: 0.25; } }
      @keyframes scrA { 0%, 84%, 88%, 100% { opacity: 0; transform: translate(0, 0); } 85%, 87% { opacity: 0.9; transform: translate(-3px, 0); } }
      @keyframes scrB { 0%, 88%, 92%, 100% { opacity: 0; transform: translate(0, 0); } 89%, 91% { opacity: 0.85; transform: translate(3px, 1px); } }
      @keyframes tgA { 0%, 94%, 98%, 100% { opacity: 0; transform: translate(0, 0); } 95% { opacity: 0.85; transform: translate(3px, -1px); } 97% { opacity: 0.6; transform: translate(-2px, 0); } }
      @keyframes tgB { 0%, 93%, 97%, 100% { opacity: 0; transform: translate(0, 0); } 94% { opacity: 0.85; transform: translate(-3px, 1px); } 96% { opacity: 0.65; transform: translate(2px, 0); } }
      @keyframes eq { 0% { transform: scaleY(0.25); } 100% { transform: scaleY(1); } }
    </style>
  </defs>
  <rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="12" fill="url(#bg)" stroke="url(#border)" stroke-width="2"/>
  <path d="M2 14 Q2 2 14 2 L${W - 14} 2 Q${W - 2} 2 ${W - 2} 14 L${W - 2} 36 L2 36 Z" fill="${C.bar}"/>
  <line x1="2" y1="36" x2="${W - 2}" y2="36" stroke="${C.line}"/>
  <circle cx="22" cy="19" r="6" fill="#FF5F56"/><circle cx="42" cy="19" r="6" fill="#FFBD2E"/><circle cx="62" cy="19" r="6" fill="#27C93F"/>
  <text x="${W / 2}" y="23" text-anchor="middle" class="title">${esc(s.login)}@nightcity: ~ — fastfetch</text>
${promptLine(64, "fastfetch --logo edgerunners")}
${logo("logo-a", () => C.cyan, (l, i) => scramble(l, 100 + i))}
${logo("logo-b", () => C.red, (l, i) => scramble(l, 200 + i))}
  <g filter="url(#glow)">
${logo("logo-main", (i) => (i < 13 ? C.yellow : C.cyan), (l) => l)}
  </g>
  <text x="340" y="96" class="header"><tspan fill="${C.yellow}">${esc(s.login)}</tspan><tspan fill="${C.mute}">@</tspan><tspan fill="${C.red}">nightcity</tspan></text>
  <text x="340" y="110" class="info" fill="${C.line}">─────────────────────────────</text>
${info}
${glitchOverlay}
  <!-- Pixelated 4-bar equalizer right beside Listening -->
  <g shape-rendering="crispEdges" transform="translate(686, 357)">
    <rect class="eq1" x="0" y="0" width="3" height="13" fill="${C.green}"/>
    <rect class="eq2" x="5" y="0" width="3" height="13" fill="${C.cyan}"/>
    <rect class="eq3" x="10" y="0" width="3" height="13" fill="${C.yellow}"/>
    <rect class="eq4" x="15" y="0" width="3" height="13" fill="${C.red}"/>
  </g>
${swatches}
${promptLine(476)}
  <rect x="228" y="463" width="9" height="16" fill="${C.yellow}" class="cursor"/>
  <text x="856" y="476" text-anchor="end" class="meta">sync: ${esc(now.stamp)}</text>
</svg>
`;
}

// ───────────────────────────── cards/games.svg [6 Full-Page Themes + Jagged Pixelated Glitch Wipe] ─────────────────────────────
function renderGames() {
  const W = 540, H = 345;
  const slot = 4.5, n = 6, T = n * slot, end = r2(100 / n);
  const delays = Array.from({ length: n }, (_, i) => (i === 0 ? 0 : -(T - i * slot)));

  const games = [
    {
      tab: "RIVALS", title: "MARVEL RIVALS", img: imgB64("rivals.jpg"),
      kicker: "6V6 HERO SHOOTER", genre: "Team-Up Action", status: "\"one more match\" (3h ago)",
      note: "flexing support so we actually win",
      bg: "#16070B", bg2: "#2C0B15", border: "#E62429", accent: "#FCEE09", fg: "#FFF6EB", dim: "#E8A8AE",
      font: SANS, hFont: SLAB, badgeBg: "#E62429", badgeFg: "#FFFFFF",
      decor: `<rect width="${W}" height="${H}" fill="url(#halftone)"/><polygon points="0,0 130,0 0,90" fill="#E62429" opacity="0.22"/><polygon points="${W},${H} ${W - 150},${H} ${W},${H - 80}" fill="#FCEE09" opacity="0.14"/>`,
    },
    {
      tab: "CYBERPUNK", title: "CYBERPUNK 2077", img: imgB64("cyberpunk.jpg"),
      kicker: "NIGHT CITY, 2077", genre: "Open-World RPG", status: "roaming Watson at 3am",
      note: "chromed out, zero eddies left",
      bg: "#090C12", bg2: "#101824", border: "#00F0FF", accent: "#FCEE09", fg: "#E6EDF3", dim: "#7CE8FF",
      font: MONO, hFont: MONO, badgeBg: "#FCEE09", badgeFg: "#090C12",
      decor: `<rect width="${W}" height="${H}" fill="url(#scan)"/><path d="M 12 42 L 12 12 L 42 12" fill="none" stroke="#FCEE09" stroke-width="2.5"/><path d="M ${W - 12} ${H - 42} L ${W - 12} ${H - 12} L ${W - 42} ${H - 12}" fill="none" stroke="#FF003C" stroke-width="2.5"/>`,
    },
    {
      tab: "DEADLOCK", title: "DEADLOCK", img: imgB64("deadlock.jpg"),
      kicker: "CURSED NEW YORK", genre: "Hero Shooter × MOBA", status: "denying every single soul",
      note: "locked in on yellow lane",
      bg: "#0B1618", bg2: "#122428", border: "#C9A24B", accent: "#68D391", fg: "#E6EFEA", dim: "#9CC5B0",
      font: SERIF, hFont: SLAB, badgeBg: "#68D391", badgeFg: "#0B1618",
      decor: `<rect x="10" y="10" width="${W - 20}" height="${H - 20}" rx="4" fill="none" stroke="#C9A24B" stroke-width="0.9" opacity="0.45"/><circle cx="${W - 48}" cy="112" r="34" fill="none" stroke="#68D391" stroke-width="1" opacity="0.18"/>`,
    },
    {
      tab: "RDR2", title: "RED DEAD II", img: imgB64("rdr2.jpg"),
      kicker: "VAN DER LINDE GANG", genre: "Western Epic", status: "fishing instead of doing missions",
      note: "just one more score, arthur",
      bg: "#EADBB8", bg2: "#D2B480", border: "#3A2414", accent: "#8B1E1E", fg: "#3A2414", dim: "#6B4423",
      font: SERIF, hFont: SLAB, badgeBg: "#8B1E1E", badgeFg: "#F5E6C8",
      decor: `<rect width="${W}" height="${H}" fill="url(#grain)"/><rect width="${W}" height="${H}" fill="url(#vig)"/><rect x="9" y="9" width="${W - 18}" height="${H - 18}" rx="4" fill="none" stroke="#5E4128" stroke-width="1" opacity="0.7"/>`,
    },
    {
      tab: "CS2", title: "COUNTER-STRIKE 2", img: imgB64("cs2.jpg"),
      kicker: "5V5 COMPETITIVE", genre: "Tactical FPS", status: "rushing B, blaming 64-tick",
      note: "eco round, deagle &amp; a dream",
      bg: "#11151D", bg2: "#1A2230", border: "#DE9B35", accent: "#DE9B35", fg: "#E8EEF7", dim: "#8DA4C7",
      font: MONO, hFont: SANS, badgeBg: "#DE9B35", badgeFg: "#11151D",
      decor: `<rect width="${W}" height="${H}" fill="url(#tacticalGrid)"/><circle cx="${W - 54}" cy="120" r="28" fill="none" stroke="#DE9B35" stroke-width="1" opacity="0.22"/><line x1="${W - 88}" y1="120" x2="${W - 20}" y2="120" stroke="#DE9B35" stroke-width="1" opacity="0.22"/><line x1="${W - 54}" y1="86" x2="${W - 54}" y2="154" stroke="#DE9B35" stroke-width="1" opacity="0.22"/>`,
    },
    {
      tab: "HADES II", title: "HADES II", img: imgB64("hades2.jpg"),
      kicker: "UNDERWORLD · MELINOË", genre: "Mythic Roguelike", status: "death to chronos (one more run)",
      note: "moon-blessed, arcana maxed",
      bg: "#100A1B", bg2: "#1F1233", border: "#E5B869", accent: "#5CFF9D", fg: "#F3EAFD", dim: "#C4A8E0",
      font: SERIF, hFont: SLAB, badgeBg: "#5CFF9D", badgeFg: "#100A1B",
      decor: `<path d="M ${W - 44} 92 A 26 26 0 1 0 ${W - 26} 134 A 20 20 0 1 1 ${W - 44} 92 Z" fill="#E5B869" opacity="0.22"/><rect x="10" y="10" width="${W - 20}" height="${H - 20}" rx="8" fill="none" stroke="#E5B869" stroke-width="0.9" opacity="0.35"/>`,
    },
  ];

  // 5 uneven horizontal bands so the wipe edge is jagged/non-straight
  const bands = [
    { cls: "b0", y: 0, h: 72 },
    { cls: "b1", y: 72, h: 64 },
    { cls: "b2", y: 136, h: 74 },
    { cls: "b3", y: 210, h: 66 },
    { cls: "b4", y: 276, h: 69 },
  ];

  const panels = games
    .map((g, i) => {
      const d = delays[i];
      const imgTag = g.img
        ? `<image href="${g.img}" x="24" y="88" width="232" height="108" preserveAspectRatio="xMidYMid slice"/>`
        : `<rect x="24" y="88" width="232" height="108" fill="${g.bg2}"/>`;
      const content = `      <rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="12" fill="url(#gbg${i})"/>
      ${g.decor}
      <rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="12" fill="none" stroke="${g.border}" stroke-width="2.2"/>

      <rect x="21" y="85" width="238" height="114" rx="4" fill="${g.border}" opacity="0.35"/>
      ${imgTag}
      <rect x="24" y="88" width="232" height="108" fill="none" stroke="${g.accent}" stroke-width="1.5" opacity="0.85"/>
      <text x="140" y="218" text-anchor="middle" font-family="${g.font}" font-size="11" font-style="italic" fill="${g.dim}">${esc(g.note)}</text>

      <text x="276" y="102" font-family="${g.hFont}" font-size="10.5" font-weight="700" letter-spacing="1.8" fill="${g.accent}">${esc(g.kicker)}</text>
      <text x="276" y="130" font-family="${g.hFont}" font-size="22" font-weight="900" fill="${g.fg}">${esc(g.title)}</text>
      <line x1="276" y1="142" x2="516" y2="142" stroke="${g.border}" stroke-width="1" opacity="0.55"/>
      <text x="276" y="164" font-family="${g.font}" font-size="12" fill="${g.fg}"><tspan fill="${g.dim}" font-weight="700">Genre:</tspan> ${esc(g.genre)}</text>
      <text x="276" y="186" font-family="${g.font}" font-size="12" fill="${g.fg}"><tspan fill="${g.dim}" font-weight="700">Vibe:</tspan> ${esc(g.status)}</text>

      <text x="24" y="280" font-family="${g.hFont}" font-size="10.5" font-weight="700" letter-spacing="1.8" fill="${g.dim}">ROTATION</text>
      <rect x="116" y="271" width="400" height="9" rx="3" fill="#000000" opacity="0.32"/>
      <rect class="fillbar" style="animation-delay:${d}s" x="116" y="271" width="400" height="9" rx="3" fill="${g.accent}"/>

      <text x="24" y="${H - 18}" font-family="${g.font}" font-size="11" fill="${g.dim}">now playing · ${i + 1}/${n}</text>
      <text x="${W - 24}" y="${H - 18}" text-anchor="end" font-family="${g.hFont}" font-size="11" font-weight="700" letter-spacing="1.5" fill="${g.accent}">${esc(g.tab)}</text>`;

      // Each panel renders its 5 bands with staggered wipe keyframes so the edge is jagged & pixelated
      return bands
        .map(
          (b, bi) => `    <g class="band ${b.cls}" clip-path="url(#bandClip${bi})" style="animation-delay:${d}s">
${content}
    </g>`
        )
        .join("\n");
    })
    .join("\n");

  const bandClips = bands
    .map((b, bi) => `    <clipPath id="bandClip${bi}"><rect x="0" y="${b.y}" width="${W}" height="${b.h}"/></clipPath>`)
    .join("\n");

  // Pixelated glitch-block swarm that tears across the card during each switch
  const pxBlocks = [
    [18, 48, 22, 10, "#00F0FF", "px1"], [42, 92, 14, 14, "#FF003C", "px2"], [12, 142, 28, 8, "#FCEE09", "px3"],
    [60, 188, 16, 12, "#00F0FF", "px1"], [24, 240, 20, 10, "#FF003C", "px2"], [80, 290, 24, 8, "#FFFFFF", "px3"],
    [110, 62, 18, 12, "#FF003C", "px2"], [140, 118, 26, 8, "#00F0FF", "px3"], [96, 208, 16, 16, "#FCEE09", "px1"],
    [160, 264, 22, 10, "#00F0FF", "px2"], [190, 80, 14, 14, "#FFFFFF", "px3"], [220, 168, 28, 10, "#FF003C", "px1"],
  ];
  const pxSvg = pxBlocks
    .map(([x, y, bw, bh, col, cls]) => `    <rect class="${cls}" x="${x}" y="${y}" width="${bw}" height="${bh}" fill="${col}"/>`)
    .join("\n");

  const tabW = 79;
  const tabsSvg = games
    .map((g, i) => {
      const x = 20 + i * (tabW + 5);
      return `    <rect x="${x}" y="20" width="${tabW}" height="22" rx="11" fill="#0B0E14" opacity="0.72" stroke="#FFFFFF" stroke-opacity="0.16"/>
    <text x="${x + tabW / 2}" y="34.5" text-anchor="middle" font-family="${SANS}" font-size="10" font-weight="700" fill="#CBD5E1">${esc(g.tab)}</text>
    <g class="tabon" style="animation-delay:${delays[i]}s">
      <rect x="${x}" y="20" width="${tabW}" height="22" rx="11" fill="${g.badgeBg}"/>
      <text x="${x + tabW / 2}" y="34.5" text-anchor="middle" font-family="${SANS}" font-size="10" font-weight="800" fill="${g.badgeFg}">${esc(g.tab)}</text>
    </g>`;
    })
    .join("\n");

  const grads = games
    .map((g, i) => `    <linearGradient id="gbg${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${g.bg}"/><stop offset="100%" stop-color="${g.bg2}"/></linearGradient>`)
    .join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Game Rotation: Marvel Rivals, Cyberpunk 2077, Deadlock, RDR2, CS2, Hades II">
  <defs>
${grads}
${bandClips}
    <pattern id="halftone" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.2" fill="#E62429" opacity="0.14"/></pattern>
    <pattern id="scan" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1" fill="#FFFFFF" opacity="0.03"/></pattern>
    <pattern id="grain" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="1" cy="2" r="0.6" fill="#3A2414" opacity="0.16"/><circle cx="5" cy="5" r="0.5" fill="#3A2414" opacity="0.12"/></pattern>
    <pattern id="tacticalGrid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M 20 0 L 0 0 0 20" fill="none" stroke="#4B69FF" stroke-width="0.6" opacity="0.14"/></pattern>
    <radialGradient id="vig" cx="50%" cy="50%" r="72%"><stop offset="58%" stop-color="#3A2414" stop-opacity="0"/><stop offset="100%" stop-color="#3A2414" stop-opacity="0.4"/></radialGradient>
    <clipPath id="cardClip"><rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="12"/></clipPath>
    <style>
      .tabon, .band { animation-duration: ${T}s; animation-iteration-count: infinite; animation-timing-function: steps(1, end); }
      .tabon { opacity: 0; animation-name: tabon; }
      .b0 { opacity: 0; animation-name: band0; }
      .b1 { opacity: 0; animation-name: band1; }
      .b2 { opacity: 0; animation-name: band2; }
      .b3 { opacity: 0; animation-name: band3; }
      .b4 { opacity: 0; animation-name: band4; }
      .fillbar { transform-box: fill-box; transform-origin: 0 50%; animation: fillbar ${T}s linear infinite; }
      .px1 { opacity: 0; animation: pxA ${slot}s steps(1, end) infinite; }
      .px2 { opacity: 0; animation: pxB ${slot}s steps(1, end) infinite; }
      .px3 { opacity: 0; animation: pxC ${slot}s steps(1, end) infinite; }
      @keyframes tabon { 0%, ${r2(end - 0.01)}% { opacity: 1; } ${end}%, 100% { opacity: 0; } }
      @keyframes band0 {
        0% { opacity: 1; clip-path: inset(0 78% 0 0); transform: translateX(-8px); }
        0.9% { opacity: 1; clip-path: inset(0 45% 0 0); transform: translateX(4px); }
        1.8% { opacity: 1; clip-path: inset(0 15% 0 0); }
        2.7%, ${r2(end - 0.2)}% { opacity: 1; clip-path: inset(0 0% 0 0); transform: translateX(0); }
        ${end}%, 100% { opacity: 0; }
      }
      @keyframes band1 {
        0% { opacity: 1; clip-path: inset(0 52% 0 0); transform: translateX(6px); }
        1.1% { opacity: 1; clip-path: inset(0 20% 0 0); transform: translateX(-5px); }
        2.2%, ${r2(end - 0.2)}% { opacity: 1; clip-path: inset(0 0% 0 0); transform: translateX(0); }
        ${end}%, 100% { opacity: 0; }
      }
      @keyframes band2 {
        0% { opacity: 1; clip-path: inset(0 88% 0 0); transform: translateX(-10px); }
        1.2% { opacity: 1; clip-path: inset(0 60% 0 0); transform: translateX(6px); }
        2.4% { opacity: 1; clip-path: inset(0 24% 0 0); transform: translateX(-3px); }
        3.5%, ${r2(end - 0.2)}% { opacity: 1; clip-path: inset(0 0% 0 0); transform: translateX(0); }
        ${end}%, 100% { opacity: 0; }
      }
      @keyframes band3 {
        0% { opacity: 1; clip-path: inset(0 65% 0 0); transform: translateX(5px); }
        1.4% { opacity: 1; clip-path: inset(0 30% 0 0); transform: translateX(-6px); }
        2.8%, ${r2(end - 0.2)}% { opacity: 1; clip-path: inset(0 0% 0 0); transform: translateX(0); }
        ${end}%, 100% { opacity: 0; }
      }
      @keyframes band4 {
        0% { opacity: 1; clip-path: inset(0 92% 0 0); }
        1.6% { opacity: 1; clip-path: inset(0 50% 0 0); transform: translateX(8px); }
        3.0% { opacity: 1; clip-path: inset(0 12% 0 0); transform: translateX(-4px); }
        4.0%, ${r2(end - 0.2)}% { opacity: 1; clip-path: inset(0 0% 0 0); transform: translateX(0); }
        ${end}%, 100% { opacity: 0; }
      }
      @keyframes pxA {
        0% { opacity: 0.95; transform: translate(0, 0); }
        3% { opacity: 0.9; transform: translate(140px, -6px); }
        6% { opacity: 0.85; transform: translate(290px, 4px); }
        9% { opacity: 0.7; transform: translate(420px, -2px); }
        12%, 100% { opacity: 0; transform: translate(${W}px, 0); }
      }
      @keyframes pxB {
        0% { opacity: 0.9; transform: translate(30px, 4px); }
        3.5% { opacity: 0.95; transform: translate(190px, -4px); }
        7% { opacity: 0.85; transform: translate(340px, 6px); }
        10.5% { opacity: 0.65; transform: translate(460px, 0); }
        13%, 100% { opacity: 0; transform: translate(${W}px, 0); }
      }
      @keyframes pxC {
        0% { opacity: 0.85; transform: translate(-10px, -4px); }
        4% { opacity: 0.9; transform: translate(110px, 6px); }
        8% { opacity: 0.8; transform: translate(260px, -4px); }
        11.5% { opacity: 0.7; transform: translate(390px, 2px); }
        14%, 100% { opacity: 0; transform: translate(${W}px, 0); }
      }
      @keyframes fillbar { 0% { transform: scaleX(0.03); } ${r2(end - 0.8)}% { transform: scaleX(1); } ${end}%, 100% { transform: scaleX(0.03); } }
    </style>
  </defs>
  <g clip-path="url(#cardClip)">
${panels}
    <g shape-rendering="crispEdges">
${pxSvg}
    </g>
${tabsSvg}
  </g>
</svg>
`;
}

// ───────────────────────────── cards/about.svg [Formula 1 Pit Wall / Telemetry] ─────────────────────────────
function renderAbout(s) {
  const W = 420, H = 385;
  const tabs = ["DRIVER", "TELEMETRY", "GARAGE"];
  const slot = 4, T = tabs.length * slot, end = r2(100 / tabs.length);
  const delays = [0, -(T - slot), -(T - 2 * slot)];
  const f1Red = "#E10600", f1Coral = "#FF5A52", f1Purple = "#C084FC", f1Green = "#4ADE80", f1Yellow = "#FACC15";

  let tx = 26, tabsSvg = "";
  tabs.forEach((nm, i) => {
    const tw = nm.length * 8 + 26;
    tabsSvg += `    <polygon points="${tx + 6},42 ${tx + tw},42 ${tx + tw - 6},66 ${tx},66" fill="#1F242D" stroke="#374151"/>
    <text x="${tx + tw / 2}" y="58" text-anchor="middle" font-family="${MONO}" font-size="11.5" font-weight="700" letter-spacing="0.8" fill="#D1D5DB">${esc(nm)}</text>
    <g class="tabon" style="animation-delay:${delays[i]}s">
      <polygon points="${tx + 6},42 ${tx + tw},42 ${tx + tw - 6},66 ${tx},66" fill="${f1Red}"/>
      <text x="${tx + tw / 2}" y="58" text-anchor="middle" font-family="${MONO}" font-size="11.5" font-weight="800" letter-spacing="0.8" fill="#FFFFFF">${esc(nm)}</text>
    </g>\n`;
    tx += tw + 8;
  });

  const tech = [
    { label: "JavaScript", sym: "JS", bg: "#F7DF1E", fg: "#0D1117" },
    { label: "Tailwind", sym: "≈", bg: "#38BDF8", fg: "#0D1117" },
    { label: "Node.js", sym: "⬢", bg: "#5FA04E", fg: "#FFFFFF" },
    { label: "MongoDB", sym: "🍃", bg: "#47A248", fg: "#FFFFFF" },
    { label: "Supabase", sym: "⚡", bg: "#3ECF8E", fg: "#0D1117" },
    { label: "Python", sym: "Py", bg: "#3776AB", fg: "#FFD43B" },
    { label: "React", sym: "⚛", bg: "#149ECA", fg: "#FFFFFF" },
    { label: "Three.js", sym: "△", bg: "#E6EDF3", fg: "#0D1117" },
    { label: "HTML/CSS", sym: "</>", bg: "#E34F26", fg: "#FFFFFF" },
  ];

  const iconGrid = tech
    .map((t, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = 26 + col * 124;
      const y = 114 + row * 72;
      const popDelay = r2(delays[2] + i * 0.08);
      return `      <g class="pop" style="animation-delay:${popDelay}s">
        <rect x="${x}" y="${y}" width="114" height="60" rx="6" fill="#171B24" stroke="#303645"/>
        <rect x="${x}" y="${y}" width="3.5" height="60" rx="1.5" fill="${f1Red}"/>
        <rect x="${x + 40}" y="${y + 8}" width="36" height="24" rx="5" fill="${t.bg}"/>
        <text x="${x + 58}" y="${y + 24.5}" text-anchor="middle" font-family="${MONO}" font-size="12" font-weight="800" fill="${t.fg}">${esc(t.sym)}</text>
        <text x="${x + 58}" y="${y + 49}" text-anchor="middle" font-family="${SANS}" font-size="11.5" font-weight="600" fill="#F9FAFB">${esc(t.label)}</text>
      </g>`;
    })
    .join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Formula 1 Pit Wall: Saurav Khatri">
  <defs>
    <pattern id="carbon" width="6" height="6" patternUnits="userSpaceOnUse">
      <rect width="6" height="6" fill="#11131A"/>
      <rect width="3" height="3" fill="#171A24"/>
      <rect x="3" y="3" width="3" height="3" fill="#171A24"/>
    </pattern>
    <clipPath id="f1Clip"><rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="12"/></clipPath>
    <style>
      .tabon, .panel, .pop { animation-duration: ${T}s; animation-iteration-count: infinite; }
      .tabon { opacity: 0; animation-name: tabon; animation-timing-function: linear; }
      .panel { opacity: 0; animation-name: panel; animation-timing-function: linear; }
      .pop { animation-name: pop; animation-timing-function: ease-out; }
      .prog { transform-box: fill-box; transform-origin: 0 50%; animation: prog ${slot}s linear infinite; }
      .drs { animation: drs 1.4s steps(1, end) infinite; }
      @keyframes tabon { 0%, ${r2(end - 0.01)}% { opacity: 1; } ${end}%, 100% { opacity: 0; } }
      @keyframes panel { 0% { opacity: 0; transform: translateX(-6px); } 3% { opacity: 1; transform: translateX(0); } ${r2(end - 1)}% { opacity: 1; } ${end}%, 100% { opacity: 0; } }
      @keyframes pop { 0% { opacity: 0.25; transform: translateY(4px); } 8%, 100% { opacity: 1; transform: translateY(0); } }
      @keyframes prog { 0% { transform: scaleX(0); } 100% { transform: scaleX(1); } }
      @keyframes drs { 0%, 60% { opacity: 1; } 61%, 100% { opacity: 0.35; } }
    </style>
  </defs>
  <g clip-path="url(#f1Clip)">
    <rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="12" fill="url(#carbon)"/>
    <rect x="0" y="0" width="${W}" height="32" fill="#181B24"/>
    <rect x="0" y="0" width="9" height="32" fill="${f1Red}"/>
    <text x="22" y="20.5" font-family="${MONO}" font-size="12" font-weight="800" letter-spacing="1.6" fill="#F8FAFC">F1 // PIT WALL · CAR #44</text>
    <rect class="drs" x="${W - 64}" y="7" width="48" height="18" rx="3" fill="${f1Green}"/>
    <text x="${W - 40}" y="19.5" text-anchor="middle" font-family="${MONO}" font-size="10" font-weight="800" fill="#090D14">DRS ON</text>
    <line x1="0" y1="32" x2="${W}" y2="32" stroke="${f1Red}" stroke-width="2"/>

${tabsSvg}
    <rect x="26" y="73" width="${W - 52}" height="2" fill="#232834"/>
    <rect class="prog" x="26" y="73" width="${W - 52}" height="2" fill="${f1Red}"/>

    <!-- DRIVER (whoami) -->
    <g class="panel" style="animation-delay:${delays[0]}s">
      <text x="26" y="116" font-family="${SANS}" font-size="26" font-weight="800" fill="#FFFFFF">${esc(s.name)}</text>
      <text x="26" y="140" font-family="${MONO}" font-size="13.5" font-weight="700" fill="${f1Coral}">@${esc(s.login)} · ${esc(s.location)}</text>
      <line x1="26" y1="156" x2="${W - 26}" y2="156" stroke="#2D3342"/>
      <text x="26" y="188" font-family="${MONO}" font-size="13.5" fill="#CBD5E1">S1  ROLE   <tspan fill="#FFFFFF" font-weight="700">Comp Sci student &amp; tinkerer</tspan></text>
      <rect x="26" y="196" width="130" height="3.5" rx="1.5" fill="${f1Purple}"/>
      <text x="26" y="226" font-family="${MONO}" font-size="13.5" fill="#CBD5E1">S2  FOCUS  <tspan fill="#FFFFFF" font-weight="700">Full-stack, UI/UX &amp; 3D</tspan></text>
      <rect x="26" y="234" width="165" height="3.5" rx="1.5" fill="${f1Green}"/>
      <text x="26" y="264" font-family="${MONO}" font-size="13.5" fill="#CBD5E1">S3  QUIRK  <tspan fill="#FFFFFF" font-weight="700">Automates out of laziness</tspan></text>
      <rect x="26" y="272" width="110" height="3.5" rx="1.5" fill="${f1Yellow}"/>
      <text x="26" y="320" font-family="${SANS}" font-size="13" font-style="italic" fill="#9CA3AF">Box box — welcome to my corner of GitHub.</text>
    </g>

    <!-- TELEMETRY (what i do) -->
    <g class="panel" style="animation-delay:${delays[1]}s">
      <text x="26" y="106" font-family="${MONO}" font-size="12" font-weight="700" letter-spacing="1.4" fill="#CBD5E1">LAP TELEMETRY // WHAT I DO</text>
${[
  ["S1", f1Purple, "Build random cool projects"],
  ["S2", f1Green, "Automate boring stuff"],
  ["S3", f1Yellow, "Web dev, UI/UX &amp; full-stack"],
  ["FL", f1Red, "Things that didn't need to exist"],
]
  .map(([tag, col, txt], i) => `      <rect x="26" y="${126 + i * 42}" width="30" height="22" rx="4" fill="${col}"/>
      <text x="41" y="${141 + i * 42}" text-anchor="middle" font-family="${MONO}" font-size="11" font-weight="800" fill="#0B0E14">${tag}</text>
      <text x="68" y="${142 + i * 42}" font-family="${SANS}" font-size="14" font-weight="600" fill="#F9FAFB">${txt}</text>`)
  .join("\n")}
      <text x="26" y="320" font-family="${SANS}" font-size="13" font-style="italic" fill="#9CA3AF">Purple sectors only. Mostly for fun.</text>
    </g>

    <!-- GARAGE (3x3 tech icon grid) -->
    <g class="panel" style="animation-delay:${delays[2]}s">
      <text x="26" y="102" font-family="${MONO}" font-size="12" font-weight="700" letter-spacing="1.4" fill="#CBD5E1">GARAGE // TECH STACK</text>
${iconGrid}
    </g>

    <rect x="0" y="${H - 32}" width="${W}" height="32" fill="#151821"/>
    <line x1="0" y1="${H - 32}" x2="${W}" y2="${H - 32}" stroke="#262B38"/>
    <text x="26" y="${H - 11.5}" font-family="${MONO}" font-size="11" font-weight="700" fill="${f1Coral}">SCUDERIA // REAUCTIONED</text>
    <text x="${W - 26}" y="${H - 11.5}" text-anchor="end" font-family="${MONO}" font-size="11" fill="#D1D5DB">LAP 2026 · SOFT TIRES</text>
  </g>
  <rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="12" fill="none" stroke="${f1Red}" stroke-width="1.6"/>
</svg>
`;
}

// ───────────────────────────── cards/htop.svg [Capri — Cyberpunk: Edgerunners 2 Style] ─────────────────────────────
function renderHtop(s) {
  const W = 380, H = 310;
  const capriRed = "#FF004C";
  const capriPurple = "#9333EA";
  const capriGreen = "#1AFF6B";
  const capriBlue = "#1D7AFC";

  const c7 = s?.commits7d ?? 14;
  const grindRatio = r2(Math.min(0.98, Math.max(0.15, c7 / 25)));
  const meters = [
    ["UNI", 0.78, 0.97, 2.3, "deadlines"],
    ["CYBER", r2(Math.max(0.1, grindRatio - 0.12)), grindRatio, 1.7, `${c7} commits / 7d`],
    ["GAME", 0.5, 0.9, 2.9, "1 more match"],
    ["SLEEP", 0.04, 0.2, 3.7, "critical"],
  ];
  const meterSvg = meters
    .map(([name, , , , note], i) => {
      const y = 76 + i * 20;
      return `    <text x="24" y="${y}" font-size="11" font-weight="800" fill="${capriGreen}">${name}</text>
    <rect x="72" y="${y - 9}" width="188" height="9" fill="#140710" stroke="#4A0A28" stroke-width="0.8"/>
    <rect class="meter m${i}" x="72" y="${y - 9}" width="188" height="9" fill="url(#capriHeat)"/>
    <text x="270" y="${y}" font-size="10.5" fill="#FBCFE8">${esc(note)}</text>`;
    })
    .join("\n");

  const procs = [
    ["1337", "R", capriGreen, "97%", "uni-assignments.svc", "surviving semester deadlines"],
    ["2077", "S", capriBlue, "42%", "side-quests.daemon", "got some plans cooking"],
    ["4242", "D", capriRed, " 8%", "cyberware-overclock", "needs more RAM (and coffee)"],
    ["0451", "R", capriGreen, "99%", "coffee.exe", "critical. do not kill."],
  ];
  const rowY = (i) => 186 + i * 20;
  const procSvg = procs
    .map(([pid, st, stc, cpu, cmd], i) => `    <text y="${rowY(i)}" font-size="11" xml:space="preserve"><tspan x="24" fill="#A855F7">${pid}</tspan><tspan x="64" fill="${stc}" font-weight="800">${st}</tspan><tspan x="84" fill="#F8FAFC">${cpu}</tspan><tspan x="124" fill="${capriGreen}">${esc(cmd)}</tspan></text>`)
    .join("\n");
  const notes = procs
    .map((p, i) => `    <text class="note" style="animation-delay:${i === 0 ? 0 : -(8 - i * 2)}s" x="24" y="${H - 22}" font-size="11"><tspan fill="${capriRed}" font-weight="800">&gt; ${p[0]}</tspan><tspan fill="#F8FAFC"> ${esc(p[5])}</tspan></text>`)
    .join("\n");

  const css = meters
    .map(([, a, b, d], i) => `      .m${i} { transform-box: fill-box; transform-origin: 0 50%; animation: m${i} ${d}s ease-in-out infinite alternate; }
      @keyframes m${i} { 0% { transform: scaleX(${a}); } 40% { transform: scaleX(${r2((a + b) / 2 + 0.05)}); } 100% { transform: scaleX(${b}); } }`)
    .join("\n");

  // Chaotic spiky Capri outer border (asymmetrical jagged shards, NOT a plain box)
  const jaggedOuter = `M 14 10 L 82 6 L 96 13 L 210 7 L 238 14 L 336 6 L 372 16 L 368 78 L 376 96 L 370 218 L 376 254 L 362 302 L 268 296 L 244 304 L 112 298 L 88 305 L 12 296 L 8 230 L 14 206 L 6 94 L 12 68 Z`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Capri Netrunner HUD: currently running">
  <defs>
    <linearGradient id="capriBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#050408"/><stop offset="60%" stop-color="#0C040E"/><stop offset="100%" stop-color="#1A0414"/>
    </linearGradient>
    <linearGradient id="capriHeat" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${capriGreen}"/><stop offset="55%" stop-color="${capriBlue}"/><stop offset="100%" stop-color="${capriRed}"/>
    </linearGradient>
    <pattern id="capriSpeck" width="14" height="14" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="3" r="0.85" fill="#FFFFFF" opacity="0.34"/>
      <circle cx="9" cy="10" r="0.7" fill="#FFFFFF" opacity="0.28"/>
      <circle cx="12" cy="2" r="0.55" fill="${capriGreen}" opacity="0.22"/>
    </pattern>
    <clipPath id="capriClip"><path d="${jaggedOuter}"/></clipPath>
    <style>
      text { font-family: ${MONO}; }
${css}
      .sel { animation: sel 8s steps(1, end) infinite; }
      @keyframes sel { 0% { transform: translateY(0); } 25% { transform: translateY(20px); } 50% { transform: translateY(40px); } 75% { transform: translateY(60px); } }
      .note { opacity: 0; animation: note 8s linear infinite; }
      @keyframes note { 0% { opacity: 0; } 1% { opacity: 1; } 24.9% { opacity: 1; } 25%, 100% { opacity: 0; } }
      .cg1 { opacity: 0; animation: cg1 3.1s steps(1, end) infinite; }
      .cg2 { opacity: 0; animation: cg2 4.3s steps(1, end) -1.3s infinite; }
      .shard1 { opacity: 0; animation: sh1 3.7s steps(1, end) infinite; }
      .shard2 { opacity: 0; animation: sh2 4.9s steps(1, end) -2.1s infinite; }
      @keyframes cg1 { 0%, 88%, 94%, 100% { opacity: 0; transform: translate(0, 0); } 89%, 91% { opacity: 0.9; transform: translate(-4px, -1px); } }
      @keyframes cg2 { 0%, 91%, 96%, 100% { opacity: 0; transform: translate(0, 0); } 92%, 94% { opacity: 0.85; transform: translate(4px, 1px); } }
      @keyframes sh1 { 0%, 89%, 93%, 100% { opacity: 0; transform: translateX(0); } 90%, 92% { opacity: 0.85; transform: translateX(-10px); } }
      @keyframes sh2 { 0%, 92%, 96%, 100% { opacity: 0; transform: translateX(0); } 93%, 95% { opacity: 0.8; transform: translateX(12px); } }
    </style>
  </defs>

  <!-- Purple rim shadow spikes behind border -->
  <path d="${jaggedOuter}" fill="none" stroke="${capriPurple}" stroke-width="3.2" opacity="0.65" transform="translate(2, 2)"/>

  <g clip-path="url(#capriClip)">
    <rect width="${W}" height="${H}" fill="url(#capriBg)"/>

    <!-- Chaotic Capri jagged crimson-magenta bursts & purple rim outlines -->
    <polygon points="0,196 36,162 24,208 68,184 44,232 94,218 58,274 114,264 76,310 0,310" fill="${capriRed}" stroke="${capriPurple}" stroke-width="1.2" opacity="0.32"/>
    <polygon points="282,0 380,0 380,92 346,62 362,108 320,82 332,36 296,44" fill="${capriRed}" stroke="${capriPurple}" stroke-width="1.2" opacity="0.28"/>
    <!-- Acid-green jagged lightning streaks (left & bottom-right) -->
    <polygon points="10,132 24,158 14,162 28,196 12,172 18,166" fill="${capriGreen}" opacity="0.72"/>
    <polygon points="348,242 366,268 354,272 372,302 350,280 356,274" fill="${capriGreen}" opacity="0.65"/>
    <rect width="${W}" height="${H}" fill="url(#capriSpeck)"/>

    <!-- Exact 2nd-Reference Capri Visor + Eyes (top-right) -->
    <g transform="translate(274, 14) scale(0.95)">
      <!-- Slanted neon-green trapezoid visor -->
      <polygon points="0,2 84,8 80,34 6,36" fill="${capriGreen}"/>
      <!-- Left eye: jagged black horned shape + green ring + cobalt-blue iris + white pupil -->
      <path d="M 8,6 L 26,10 L 34,3 L 28,14 L 33,28 L 16,32 L 10,27 L 7,31 L 11,24 L 6,16 Z" fill="#050408"/>
      <circle cx="20" cy="19" r="8.2" fill="none" stroke="${capriGreen}" stroke-width="1.6"/>
      <circle cx="20" cy="19" r="6.4" fill="${capriBlue}"/>
      <circle cx="20" cy="19" r="3.4" fill="#FFFFFF" stroke="#050408" stroke-width="0.9"/>
      <!-- Right eye: black winking/slashed X-curve -->
      <path d="M 46,29 Q 60,12 77,22 Q 61,19 46,29 Z" fill="#050408"/>
      <path d="M 52,11 L 68,29 L 64,29 L 50,13 Z" fill="#050408"/>
    </g>

    <!-- Header with Capri chromatic glitch -->
    <text x="24" y="34" class="cg1" font-size="12" font-weight="800" letter-spacing="1.5" fill="${capriGreen}">NETRUNNER // SYS_MON</text>
    <text x="24" y="34" class="cg2" font-size="12" font-weight="800" letter-spacing="1.5" fill="${capriBlue}">NETRUNNER // SYS_MON</text>
    <text x="24" y="34" font-size="12" font-weight="800" letter-spacing="1.5" fill="${capriRed}">NETRUNNER // <tspan fill="${capriGreen}">SYS_MON</tspan></text>
    <polygon points="22,44 260,42 252,46 22,47" fill="${capriRed}" opacity="0.75"/>

${meterSvg}

    <rect x="20" y="154" width="${W - 40}" height="18" fill="${capriRed}" opacity="0.22"/>
    <text y="167" font-size="10.5" font-weight="800" fill="${capriGreen}" xml:space="preserve"><tspan x="24">PID</tspan><tspan x="64">S</tspan><tspan x="84">CPU</tspan><tspan x="124">PROCESS</tspan></text>
    <g class="sel">
      <rect x="20" y="${rowY(0) - 14}" width="${W - 40}" height="20" fill="${capriGreen}" opacity="0.14"/>
      <rect x="20" y="${rowY(0) - 14}" width="3.5" height="20" fill="${capriGreen}"/>
    </g>
${procSvg}
    <line x1="20" y1="${H - 42}" x2="${W - 20}" y2="${H - 42}" stroke="${capriRed}" stroke-dasharray="4 3" opacity="0.55"/>
${notes}

    <!-- Capri jagged glitch shards -->
    <polygon class="shard1" points="0,122 220,116 204,124 0,128" fill="${capriRed}"/>
    <polygon class="shard2" points="140,218 380,212 380,220 155,224" fill="${capriGreen}"/>
  </g>

  <!-- Chaotic spiky Capri outer border + protruding lightning spikes -->
  <path d="${jaggedOuter}" fill="none" stroke="${capriRed}" stroke-width="2"/>
  <polygon points="24,8 46,1 38,9" fill="${capriRed}" stroke="${capriPurple}" stroke-width="0.8"/>
  <polygon points="354,4 378,2 366,14" fill="${capriGreen}"/>
  <polygon points="4,244 16,258 2,268" fill="${capriRed}" stroke="${capriPurple}" stroke-width="0.8"/>
  <polygon points="376,274 364,292 378,298" fill="${capriGreen}"/>
</svg>
`;
}

// ───────────────────────────── cards/lore.svg [Samurai Sumi-e + Recent Repos] ─────────────────────────────
function renderLore(s) {
  const W = 480, H = 310, T = 15;
  const levels = { REPO: ["#C9A24B", "蔵"], LORE: ["#D7372B", "道"], QUEST: ["#FF4A3D", "斬"] };
  const repoLines = s.recentRepos.slice(0, 4).map((r) => [
    "REPO",
    `${trunc(r.name, 20).padEnd(21)} [${trunc(r.lang, 10)}] ★${r.stars}`,
  ]);
  const lines = [
    ...repoLines,
    ["LORE", "still not over edgerunners. never will be"],
    ["LORE", "side-quest syndrome: 4h automating a 5m task"],
    ["QUEST", "modding the game before even playing it"],
    ["QUEST", "sleep.service: uni deadline detected"],
  ];

  let css = "";
  const appear = lines.map((_, i) => r2(((0.5 + i * 1.25) / T) * 100));
  const svgLines = lines
    .map(([lvl, msg], i) => {
      const y = 84 + i * 22;
      css += `      .l${i} { opacity: 0; animation: l${i} ${T}s steps(1, end) infinite; }
      @keyframes l${i} { 0% { opacity: 0; } ${appear[i]}% { opacity: 1; } 94% { opacity: 0; } }\n`;
      const [col, kanji] = levels[lvl];
      return `    <g class="l${i}">
      <text y="${y}" font-family="${MONO}" font-size="11" xml:space="preserve"><tspan x="20" font-family="${SERIF}" font-size="13" fill="${col}" font-weight="700">${kanji}</tspan><tspan x="38" fill="${col}" font-weight="700">${lvl.padEnd(5)}</tspan><tspan x="84" fill="#EDE3D0">${esc(msg)}</tspan></text>
    </g>`;
    })
    .join("\n");
  css += `      .walk { animation: walk ${T}s steps(1, end) infinite; }
      @keyframes walk { 0% { transform: translateY(0); } ${appear.map((p, i) => `${p}% { transform: translateY(${(i + 1) * 22}px); }`).join(" ")} 94% { transform: translateY(0); } }\n`;

  const petals = [[410, 9, 0], [320, 12, -4], [450, 10, -7], [210, 13, -2], [360, 11, -9], [120, 14, -5]];
  const petalSvg = petals
    .map((_, i) => `    <g class="petal pt${i}"><ellipse cx="0" cy="0" rx="4.5" ry="2.6" fill="#E8A0A8" opacity="0.72"/></g>`)
    .join("\n");
  css += petals
    .map(([x, d, delay], i) => `      .pt${i} { animation: pt${i} ${d}s linear ${delay}s infinite; }
      @keyframes pt${i} { 0% { transform: translate(${x}px, 16px) rotate(0deg); } 50% { transform: translate(${x - 45}px, ${H / 2}px) rotate(200deg); } 100% { transform: translate(${x - 95}px, ${H + 10}px) rotate(400deg); } }`)
    .join("\n");

  // Monochrome detailed Japanese Pagoda Temple backdrop (single warm gold/parchment hue at varied opacities)
  const templeRows = [
    "..............33..............",
    "..............33..............",
    ".............3443.............",
    "............233332............",
    ".........123344443321.........",
    "........12333333333321........",
    "..........2211221122..........",
    "..........2322332232..........",
    ".......1233344444433321.......",
    "......123333333333333321......",
    "........22112222221122........",
    "........23221133112232........",
    ".....12333344444444333321.....",
    "....1233333333333333333321....",
    "......221122112211221122......",
    "......232211223322112232......",
    "......232211223322112232......",
    "....1122222222332222222211....",
    "...112222222222222222222211...",
    "..11111111111111111111111111..",
  ];
  const templeOp = { "1": "0.08", "2": "0.14", "3": "0.21", "4": "0.28" };
  let templePixels = "";
  templeRows.forEach((row, r) => {
    [...row].forEach((ch, c) => {
      const op = templeOp[ch];
      if (op) templePixels += `<rect x="${252 + c * 7}" y="${124 + r * 7}" width="7" height="7" fill="#C9A24B" opacity="${op}"/>`;
    });
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Samurai lore and recent repos chronicle">
  <defs>
    <linearGradient id="inkBg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#120E0D"/><stop offset="100%" stop-color="#1D1513"/>
    </linearGradient>
    <clipPath id="inkClip"><rect x="3" y="3" width="${W - 6}" height="${H - 6}" rx="10"/></clipPath>
    <style>
      .cursor { animation: blink 1.1s steps(1, end) infinite; }
      @keyframes blink { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }
${css}
      .seal { animation: seal 15s steps(1, end) infinite; }
      @keyframes seal { 0%, 85% { opacity: 0.4; } 86%, 94% { opacity: 1; } 95%, 100% { opacity: 0.4; } }
    </style>
  </defs>
  <rect x="3" y="3" width="${W - 6}" height="${H - 6}" rx="10" fill="url(#inkBg)"/>
  <g clip-path="url(#inkClip)">
    <!-- Monochrome Pixelated Japanese Pagoda Temple backdrop -->
    <g shape-rendering="crispEdges">
      ${templePixels}
    </g>
    <path d="M 412 155 A 68 68 0 1 1 368 92" fill="none" stroke="#EDE3D0" stroke-width="10" stroke-linecap="round" opacity="0.05"/>
    <text x="448" y="42" font-family="${SERIF}" font-size="24" fill="#D7372B" opacity="0.26" writing-mode="tb">伝説</text>

    <text x="20" y="34" font-family="${SERIF}" font-size="13.5" font-weight="700" letter-spacing="1.8" fill="#C9A24B">武士道 // REPO &amp; LORE CHRONICLE</text>
    <text x="${W - 20}" y="34" text-anchor="end" font-family="${MONO}" font-size="11" fill="#8C7B6B">recent.log</text>
    <path d="M 20 46 Q 140 43 260 46 T ${W - 20} 45" stroke="#D7372B" stroke-width="1.5" fill="none" opacity="0.75"/>

${svgLines}
    <g class="walk"><rect class="cursor" x="20" y="${84 - 10}" width="7" height="12" fill="#D7372B"/></g>
${petalSvg}

    <path d="M 20 ${H - 36} Q 140 ${H - 39} 260 ${H - 36} T ${W - 20} ${H - 37}" stroke="#D7372B" stroke-width="1.2" fill="none" opacity="0.6"/>
    <text x="20" y="${H - 15}" font-family="${MONO}" font-size="10.8" fill="#B8A88F"><tspan font-family="${SERIF}" fill="#D7372B" font-weight="700">巻物</tspan>  no matter how chromed up, never forget why you tinker</text>
    <g class="seal">
      <rect x="${W - 38}" y="${H - 32}" width="22" height="22" rx="2" fill="#D7372B"/>
      <text x="${W - 27}" y="${H - 15}" text-anchor="middle" font-family="${SERIF}" font-size="14" font-weight="700" fill="#EDE3D0">侍</text>
    </g>
  </g>
  <rect x="3" y="3" width="${W - 6}" height="${H - 6}" rx="10" fill="none" stroke="#C9A24B" stroke-width="1.5"/>
  <rect x="8" y="8" width="${W - 16}" height="${H - 16}" rx="6" fill="none" stroke="#C9A24B" stroke-width="0.8" opacity="0.45"/>
</svg>
`;
}

// ───────────────────────────── Negative-Space Animated Uploaded Sprites ─────────────────────────────
function renderSpriteLeft() {
  const W = 540, H = 108;
  const spidey = imgB64("sprite_spidey.png");
  const pikachu = imgB64("sprite_pikachu.png");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Pixel Spider-Man and Pikachu">
  <defs>
    <style>
      .spidey { animation: bobS 2.6s ease-in-out infinite; }
      .pika { animation: hopP 1.7s steps(2, end) infinite; }
      .spark { animation: tw 1.9s steps(1, end) infinite; }
      @keyframes bobS { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-7px); } }
      @keyframes hopP { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-6px); } }
      @keyframes tw { 0%, 60% { opacity: 0.2; } 70%, 100% { opacity: 1; } }
    </style>
  </defs>
  <rect class="spark" x="28" y="30" width="3" height="3" fill="${C.red}"/>
  <rect class="spark" x="240" y="78" width="3" height="3" fill="${C.cyan}"/>
  <rect class="spark" x="492" y="22" width="3" height="3" fill="${C.yellow}"/>
  <g class="spidey">
    <image href="${spidey}" x="64" y="10" width="76" height="90" preserveAspectRatio="xMidYMid meet"/>
  </g>
  <g class="pika">
    <image href="${pikachu}" x="356" y="24" width="68" height="68" preserveAspectRatio="xMidYMid meet"/>
  </g>
</svg>
`;
}

function renderSpriteRightTop() {
  const W = 400, H = 90;
  const gengar = imgB64("sprite_gengar.png");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Pixel Gengar">
  <defs>
    <style>
      .gengar { animation: floatG 2.9s ease-in-out infinite; }
      .spark { animation: tw 2.1s steps(1, end) infinite; }
      @keyframes floatG { 0%, 100% { transform: translate(0px, 0px); } 50% { transform: translate(6px, -7px); } }
      @keyframes tw { 0%, 60% { opacity: 0.15; } 70%, 100% { opacity: 0.95; } }
    </style>
  </defs>
  <rect class="spark" x="44" y="42" width="3" height="3" fill="${C.purple}"/>
  <rect class="spark" x="348" y="26" width="3" height="3" fill="${C.cyan}"/>
  <g class="gengar">
    <image href="${gengar}" x="220" y="8" width="76" height="76" preserveAspectRatio="xMidYMid meet"/>
  </g>
</svg>
`;
}

function renderSpriteRightMid() {
  const W = 400, H = 86;
  const f1 = imgB64("sprite_f1.png");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Pixel Ferrari F1 Car">
  <defs>
    <style>
      .car { animation: zoomF1 5.5s linear infinite; }
      .kerb { animation: kerb 0.9s linear infinite; }
      @keyframes zoomF1 { 0% { transform: translateX(-180px); } 100% { transform: translateX(${W + 20}px); } }
      @keyframes kerb { 0% { transform: translateX(0); } 100% { transform: translateX(-32px); } }
    </style>
  </defs>
  <!-- Subtle F1 track line -->
  <line x1="16" y1="68" x2="${W - 16}" y2="68" stroke="#30363D" stroke-width="1.5" stroke-dasharray="10 6"/>
  <g class="car">
    <image href="${f1}" x="0" y="10" width="150" height="62" preserveAspectRatio="xMidYMid meet"/>
  </g>
</svg>
`;
}

// ───────────────────────────── cards/footer.svg ─────────────────────────────
function renderFooter(s) {
  const W = 880, H = 96, CW = 7.8, T = 10;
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

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Thanks for stopping by">
  <defs>
    <linearGradient id="fborder" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${C.yellow}"/><stop offset="50%" stop-color="${C.cyan}"/><stop offset="100%" stop-color="${C.red}"/>
    </linearGradient>
    <style>
      text { font-family: ${MONO}; }
      .out { opacity: 0; animation: out ${T}s steps(1, end) infinite; }
      .typing { animation: typing ${T}s steps(1, end) infinite; }
      @keyframes out { 0% { opacity: 0; } 47% { opacity: 1; } 95% { opacity: 0; } }
      @keyframes typing { 0% { opacity: 1; } 47% { opacity: 0; } 95% { opacity: 1; } }
    </style>
    <clipPath id="typeClip"><rect x="${x0}" y="18" width="${r2(pre.length * CW)}" height="22">
      <animate attributeName="width" values="${widthVals}" keyTimes="${keyTimes}" dur="${T}s" calcMode="discrete" repeatCount="indefinite"/>
    </rect></clipPath>
  </defs>
  <rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="10" fill="${C.bg0}" stroke="url(#fborder)" stroke-width="1.5"/>
  <g clip-path="url(#typeClip)">
    <text x="${x0}" y="34" font-size="13" textLength="${r2(total * CW)}" lengthAdjust="spacingAndGlyphs" xml:space="preserve"><tspan fill="${C.yellow}" font-weight="700">${esc(s.login)}</tspan><tspan fill="${C.mute}">@</tspan><tspan fill="${C.cyan}" font-weight="700">nightcity</tspan><tspan fill="${C.mute}">:~$ </tspan><tspan fill="${C.fg}">${esc(cmd)}</tspan></text>
  </g>
  <g class="typing"><rect x="${r2(x0 + pre.length * CW)}" y="22" width="8" height="15" fill="${C.yellow}">
    <animate attributeName="x" values="${curVals}" keyTimes="${keyTimes}" dur="${T}s" calcMode="discrete" repeatCount="indefinite"/>
  </rect></g>
  <g class="out">
    <text x="${x0}" y="60" font-size="13" fill="${C.cyan}">Thanks for stopping by — feel free to look around.</text>
  </g>
  <text x="${W - 24}" y="76" text-anchor="end" font-size="11" fill="${C.mute}">exit 0 · lalitpur, np</text>
</svg>
`;
}

// ───────────────────────────── Staggered Masonry Columns ─────────────────────────────
function stripOuterSvg(svgText) {
  return svgText
    .replace(/^<svg[^>]*>\s*/i, "")
    .replace(/\s*<\/svg>\s*$/i, "");
}

function renderColLeft(s) {
  const W = 540, H = 900;
  const gamesInner = stripOuterSvg(renderGames());
  const htopInner = stripOuterSvg(renderHtop(s));
  const spidey = imgB64("sprite_spidey.gif");
  const pikachu = imgB64("sprite_pikachu.gif");
  const lucy = imgB64("dfpjppc-5b93dfc7-28b6-4d8d-8381-5c8e3536402f.gif");
  const rogue = imgB64("9df9d8370ba1bc851b73a7c8ad1b606f.gif");
  const gambit = imgB64("x.gif");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Lucy, Games rotation, pixel companions, and Capri Netrunner HUD">
  <defs>
    <style>
      .spidey { animation: bobS 2.6s ease-in-out infinite; }
      .pika { animation: hopP 1.7s steps(2, end) infinite; }
      .lucy { animation: floatL 3.1s ease-in-out infinite; }
      .rogue { animation: bobR 2.8s ease-in-out -0.8s infinite; }
      .gambit { animation: bobS 2.4s ease-in-out -1.4s infinite; }
      .spark { animation: tw 1.9s steps(1, end) infinite; }
      @keyframes bobS { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-7px); } }
      @keyframes hopP { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-6px); } }
      @keyframes floatL { 0%, 100% { transform: translate(0px, 0px); } 50% { transform: translate(-4px, -6px); } }
      @keyframes bobR { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-5px); } }
      @keyframes tw { 0%, 60% { opacity: 0.2; } 70%, 100% { opacity: 1; } }
    </style>
  </defs>
  <!-- Top-left negative space: Lucy + Pikachu staggered -->
  <rect class="spark" x="48" y="22" width="3" height="3" fill="${C.cyan}"/>
  <rect class="spark" x="466" y="42" width="3" height="3" fill="${C.yellow}"/>
  <g class="lucy">
    <image href="${lucy}" x="82" y="-6" width="94" height="94" preserveAspectRatio="xMidYMid meet"/>
  </g>
  <g class="pika">
    <image href="${pikachu}" x="382" y="16" width="66" height="66" preserveAspectRatio="xMidYMid meet"/>
  </g>

  <!-- 6-theme Games Card (higher on left) -->
  <svg x="0" y="76" width="540" height="345" viewBox="0 0 540 345">
${gamesInner}
  </svg>

  <!-- Middle negative space: Spider-Man + Gambit staggered -->
  <g class="spidey">
    <image href="${spidey}" x="38" y="446" width="84" height="98" preserveAspectRatio="xMidYMid meet"/>
  </g>
  <g class="gambit">
    <image href="${gambit}" x="374" y="468" width="108" height="96" preserveAspectRatio="xMidYMid meet"/>
  </g>

  <!-- Bottom-left: Capri Netrunner HUD + Rogue in right negative space -->
  <svg x="10" y="576" width="380" height="310" viewBox="0 0 380 310">
${htopInner}
  </svg>
  <g class="rogue">
    <image href="${rogue}" x="418" y="712" width="106" height="106" preserveAspectRatio="xMidYMid meet"/>
  </g>
</svg>
`;
}

function renderColRight(s) {
  const W = 480, H = 980;
  const aboutInner = stripOuterSvg(renderAbout(s));
  const loreInner = stripOuterSvg(renderLore(s));
  const gengar = imgB64("sprite_gengar.gif");
  const magneto = imgB64("capcom-marvel.gif");
  const f1 = imgB64("sprite_f1.gif");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Magneto, Gengar, F1 Pit Wall, Ferrari F1, and Samurai Lore">
  <defs>
    <style>
      .gengar { animation: floatG 2.9s ease-in-out infinite; }
      .magneto { animation: floatM 3.2s ease-in-out -1.1s infinite; }
      .car { animation: zoomF1 5.2s linear infinite; }
      .spark { animation: tw2 2.1s steps(1, end) infinite; }
      @keyframes floatG { 0%, 100% { transform: translate(0px, 0px); } 50% { transform: translate(6px, -7px); } }
      @keyframes floatM { 0%, 100% { transform: translate(0px, 0px); } 50% { transform: translate(-5px, -8px); } }
      @keyframes zoomF1 { 0% { transform: translateX(-160px); } 100% { transform: translateX(${W + 20}px); } }
      @keyframes tw2 { 0%, 60% { opacity: 0.15; } 70%, 100% { opacity: 0.95; } }
    </style>
  </defs>
  <!-- Deep top-right negative space: Magneto high, Gengar lower-right so right column breaks alignment -->
  <rect class="spark" x="48" y="42" width="3" height="3" fill="${C.purple}"/>
  <rect class="spark" x="424" y="132" width="3" height="3" fill="${C.cyan}"/>
  <g class="magneto">
    <image href="${magneto}" x="56" y="18" width="96" height="84" preserveAspectRatio="xMidYMid meet"/>
  </g>
  <g class="gengar">
    <image href="${gengar}" x="320" y="96" width="76" height="76" preserveAspectRatio="xMidYMid meet"/>
  </g>

  <!-- F1 Pit Wall Card pushed way down (y=194 vs games y=76) -->
  <svg x="30" y="194" width="420" height="385" viewBox="0 0 420 385">
${aboutInner}
  </svg>

  <!-- Middle negative space: Zooming Ferrari F1 car -->
  <line x1="20" y1="646" x2="${W - 20}" y2="646" stroke="#30363D" stroke-width="1.5" stroke-dasharray="10 6"/>
  <g class="car">
    <image href="${f1}" x="0" y="588" width="150" height="62" preserveAspectRatio="xMidYMid meet"/>
  </g>

  <!-- Bottom-right: Samurai Repo & Lore Chronicle pushed down to y=668 -->
  <svg x="0" y="668" width="480" height="310" viewBox="0 0 480 310">
${loreInner}
  </svg>
</svg>
`;
}

// ───────────────────────────── main ─────────────────────────────
const stats = await getStats();
mkdirSync(join(ROOT, "cards"), { recursive: true });
const out = {
  "terminal.svg": renderTerminal(stats),
  "cards/games.svg": renderGames(),
  "cards/about.svg": renderAbout(stats),
  "cards/htop.svg": renderHtop(stats),
  "cards/lore.svg": renderLore(stats),
  "cards/col_left.svg": renderColLeft(stats),
  "cards/col_right.svg": renderColRight(stats),
  "cards/footer.svg": renderFooter(stats),
};
for (const [file, svg] of Object.entries(out)) writeFileSync(join(ROOT, file), svg, "utf8");
console.log(`Generated ${Object.keys(out).length} SVGs for ${stats.login}: ${stats.repos} repos, ${stats.stars} stars`);
