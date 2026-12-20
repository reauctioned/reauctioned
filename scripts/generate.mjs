#!/usr/bin/env node
/**
 * Generates the animated GitHub profile SVGs (distinct non-terminal aesthetics):
 *   terminal.svg      – fastfetch terminal (Braille ER logo + live stats)   [neon terminal]
 *   cards/games.svg   – RDR2 western ledger w/ embedded game title cards      [frontier western]
 *   cards/about.svg   – sleek dark-glass bento card (whoami / what i do / stack) [clean bento]
 *   cards/htop.svg    – chamfered Cyberpunk Netrunner HUD telemetry           [cyberpunk hud]
 *   cards/lore.svg    – Samurai sumi-e plaque w/ drifting sakura petals       [ink & steel]
 *   cards/footer.svg  – compact typewriter sign-off                           [neon bar]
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
  location: "Lalitpur, Nepal", createdAt: null,
  langs: [["JavaScript", 65], ["Python", 20], ["QML", 5], ["CSS", 5]],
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

function imgB64(filename) {
  try {
    const buf = readFileSync(join(ROOT, "assets", filename));
    return `data:image/jpeg;base64,${buf.toString("base64")}`;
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
    .map(([k, v], i) => `    <text x="340" y="${128 + i * 22}" class="info"><tspan fill="${C.cyan}" font-weight="700">${esc(k)}</tspan><tspan fill="${C.mute}">: </tspan><tspan fill="${C.fg}">${esc(v)}</tspan></text>`)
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
      @keyframes blink { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }
      @keyframes mainFlicker { 0%, 84%, 92%, 100% { opacity: 1; } 85%, 91% { opacity: 0.25; } }
      @keyframes scrA { 0%, 84%, 88%, 100% { opacity: 0; transform: translate(0, 0); } 85%, 87% { opacity: 0.9; transform: translate(-3px, 0); } }
      @keyframes scrB { 0%, 88%, 92%, 100% { opacity: 0; transform: translate(0, 0); } 89%, 91% { opacity: 0.85; transform: translate(3px, 1px); } }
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
${swatches}
${promptLine(476)}
  <rect x="228" y="463" width="9" height="16" fill="${C.yellow}" class="cursor"/>
  <text x="856" y="476" text-anchor="end" class="meta">sync: ${esc(now.stamp)}</text>
</svg>
`;
}

// ───────────────────────────── cards/games.svg [RDR2 Western + Real Title Cards] ─────────────────────────────
function renderGames() {
  const W = 540, H = 340;
  const slot = 4.5, n = 3, T = n * slot, end = r2(100 / n);
  const delays = [0, -(T - slot), -(T - 2 * slot)];

  const games = [
    {
      tab: "MARVEL RIVALS", img: imgB64("rivals.jpg"),
      genre: "6v6 Hero Shooter", seen: "\"one more match\" (3h ago)",
      bounty: "$3,000 & my sleep schedule", note: "team-up enjoyer // lock-in mode",
    },
    {
      tab: "CYBERPUNK 2077", img: imgB64("cyberpunk.jpg"),
      genre: "Open-World RPG", seen: "chooming around Night City",
      bounty: "500k eddies, dead or chromed", note: "preem build // zero eddies left",
    },
    {
      tab: "DEADLOCK", img: imgB64("deadlock.jpg"),
      genre: "Hero Shooter × MOBA", seen: "farming souls, dodging ults",
      bounty: "one (1) clean lane", note: "locked in // lane bully",
    },
  ];

  // Tab buttons across top
  let tx = 24;
  let tabsSvg = "";
  games.forEach((g, i) => {
    const tw = g.tab.length * 7.8 + 24;
    tabsSvg += `    <rect x="${tx}" y="52" width="${tw}" height="24" rx="2" fill="#D2B480" stroke="#5E4128" stroke-width="1"/>
    <text x="${tx + tw / 2}" y="68" text-anchor="middle" font-family="${SLAB}" font-size="11" font-weight="700" letter-spacing="0.6" fill="#4A301B">${esc(g.tab)}</text>
    <g class="tabon" style="animation-delay:${delays[i]}s">
      <rect x="${tx}" y="52" width="${tw}" height="24" rx="2" fill="#8B1E1E" stroke="#3A2414" stroke-width="1"/>
      <text x="${tx + tw / 2}" y="68" text-anchor="middle" font-family="${SLAB}" font-size="11" font-weight="700" letter-spacing="0.6" fill="#F5E6C8">${esc(g.tab)}</text>
    </g>\n`;
    tx += tw + 8;
  });

  const panels = games
    .map((g, i) => {
      const d = delays[i];
      const imgTag = g.img
        ? `<image href="${g.img}" x="26" y="96" width="228" height="106" preserveAspectRatio="xMidYMid slice"/>`
        : `<rect x="26" y="96" width="228" height="106" fill="#3A2414"/>`;
      return `    <g class="panel" style="animation-delay:${d}s">
      <!-- Framed Game Title Card -->
      <rect x="23" y="93" width="234" height="112" fill="#3A2414"/>
      ${imgTag}
      <rect x="26" y="96" width="228" height="106" fill="none" stroke="#8B1E1E" stroke-width="1.5" opacity="0.7"/>
      <text x="140" y="222" text-anchor="middle" font-family="${SERIF}" font-size="11" font-style="italic" fill="#5E4128">${esc(g.note)}</text>

      <!-- Wanted Ledger Details -->
      <text x="272" y="108" font-family="${SLAB}" font-size="10.5" letter-spacing="2.5" fill="#7A5C3E">★ WANTED // ACTIVE ★</text>
      <text x="272" y="132" font-family="${SLAB}" font-size="20" font-weight="900" fill="#8B1E1E">${esc(g.tab)}</text>
      <line x1="272" y1="142" x2="514" y2="142" stroke="#5E4128" stroke-width="1"/>
      <text x="272" y="164" font-family="${SERIF}" font-size="12" fill="#3A2414"><tspan font-weight="700">Genre:</tspan> <tspan font-style="italic">${esc(g.genre)}</tspan></text>
      <text x="272" y="186" font-family="${SERIF}" font-size="12" fill="#3A2414"><tspan font-weight="700">Last Seen:</tspan> <tspan font-style="italic">${esc(g.seen)}</tspan></text>
      <text x="272" y="208" font-family="${SERIF}" font-size="12" fill="#3A2414"><tspan font-weight="700">Reward:</tspan> <tspan font-style="italic" fill="#8B1E1E">${esc(g.bounty)}</tspan></text>

      <!-- Session Meter -->
      <text x="26" y="264" font-family="${SLAB}" font-size="10.5" letter-spacing="2" fill="#5E4128">SESSION PROGRESS</text>
      <rect x="166" y="254" width="346" height="11" fill="none" stroke="#3A2414" stroke-width="1.2"/>
      <rect class="fillbar" style="animation-delay:${d}s" x="168" y="256" width="342" height="7" fill="#8B1E1E"/>
    </g>`;
    })
    .join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Now Playing: Marvel Rivals, Cyberpunk 2077, Deadlock">
  <defs>
    <linearGradient id="parch" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#EDE0C2"/><stop offset="100%" stop-color="#D4B883"/>
    </linearGradient>
    <radialGradient id="vig" cx="50%" cy="50%" r="72%">
      <stop offset="58%" stop-color="#3A2414" stop-opacity="0"/><stop offset="100%" stop-color="#3A2414" stop-opacity="0.42"/>
    </radialGradient>
    <pattern id="grain" width="7" height="7" patternUnits="userSpaceOnUse">
      <circle cx="1" cy="2" r="0.6" fill="#3A2414" opacity="0.16"/><circle cx="5" cy="5" r="0.5" fill="#3A2414" opacity="0.12"/>
    </pattern>
    <clipPath id="cardClip"><rect x="3" y="3" width="${W - 6}" height="${H - 6}" rx="8"/></clipPath>
    <style>
      .tabon, .panel { animation-duration: ${T}s; animation-iteration-count: infinite; animation-timing-function: linear; }
      .tabon { opacity: 0; animation-name: tabon; }
      .panel { opacity: 0; animation-name: panel; }
      .fillbar { transform-box: fill-box; transform-origin: 0 50%; animation: fillbar ${T}s linear infinite; }
      .prog { transform-box: fill-box; transform-origin: 0 50%; animation: prog ${slot}s linear infinite; }
      @keyframes tabon { 0%, ${r2(end - 0.01)}% { opacity: 1; } ${end}%, 100% { opacity: 0; } }
      @keyframes panel { 0% { opacity: 0; transform: translateY(4px); } 3% { opacity: 1; transform: translateY(0); } ${r2(end - 1)}% { opacity: 1; } ${end}%, 100% { opacity: 0; } }
      @keyframes fillbar { 0% { transform: scaleX(0.02); } ${r2(end - 1)}% { transform: scaleX(1); } ${end}%, 100% { transform: scaleX(0.02); } }
      @keyframes prog { 0% { transform: scaleX(0); } 100% { transform: scaleX(1); } }
    </style>
  </defs>
  <rect x="3" y="3" width="${W - 6}" height="${H - 6}" rx="8" fill="url(#parch)"/>
  <g clip-path="url(#cardClip)">
    <!-- Western Header Banner (no terminal chrome) -->
    <text x="${W / 2}" y="28" text-anchor="middle" font-family="${SLAB}" font-size="13" font-weight="900" letter-spacing="3.5" fill="#3A2414">★  OUTLAW ROTATION // NOW PLAYING  ★</text>
    <line x1="24" y1="38" x2="${W - 24}" y2="38" stroke="#5E4128" stroke-width="1"/>
${tabsSvg}
    <rect x="24" y="82" width="${W - 48}" height="2" fill="#B89763"/>
    <rect class="prog" x="24" y="82" width="${W - 48}" height="2" fill="#8B1E1E"/>
${panels}
    <!-- Footer Stamp -->
    <line x1="24" y1="${H - 40}" x2="${W - 24}" y2="${H - 40}" stroke="#5E4128" stroke-width="1"/>
    <text x="${W / 2}" y="${H - 18}" text-anchor="middle" font-family="${SLAB}" font-size="11" letter-spacing="3" fill="#3A2414">★ EST. NIGHT CITY ★ GG, NO RE ★</text>
    <rect width="${W}" height="${H}" fill="url(#grain)"/>
    <rect width="${W}" height="${H}" fill="url(#vig)"/>
  </g>
  <!-- Double Inked Frontier Frame + Corner Rivets -->
  <rect x="3" y="3" width="${W - 6}" height="${H - 6}" rx="8" fill="none" stroke="#3A2414" stroke-width="2.5"/>
  <rect x="9" y="9" width="${W - 18}" height="${H - 18}" rx="4" fill="none" stroke="#5E4128" stroke-width="1" opacity="0.7"/>
  <circle cx="16" cy="16" r="3" fill="#5E4128"/><circle cx="${W - 16}" cy="16" r="3" fill="#5E4128"/>
  <circle cx="16" cy="${H - 16}" r="3" fill="#5E4128"/><circle cx="${W - 16}" cy="${H - 16}" r="3" fill="#5E4128"/>
</svg>
`;
}

// ───────────────────────────── cards/about.svg [Clean Dark-Glass Bento Card] ─────────────────────────────
function renderAbout(s) {
  const W = 330, H = 340;
  const tabs = ["whoami", "what i do", "stack"];
  const slot = 4, T = tabs.length * slot, end = r2(100 / tabs.length);
  const delays = [0, -(T - slot), -(T - 2 * slot)];
  const cols = ["#6CB6FF", "#8DDB8C", "#F69D50", "#DCBDFB"];

  let tx = 20, tabsSvg = "";
  tabs.forEach((nm, i) => {
    const tw = nm.length * 6.8 + 20;
    tabsSvg += `    <rect x="${tx}" y="22" width="${tw}" height="24" rx="12" fill="#21262D" stroke="#30363D"/>
    <text x="${tx + tw / 2}" y="38" text-anchor="middle" font-family="${SANS}" font-size="11.5" font-weight="600" fill="#8B949E">${esc(nm)}</text>
    <g class="tabon" style="animation-delay:${delays[i]}s">
      <rect x="${tx}" y="22" width="${tw}" height="24" rx="12" fill="#6CB6FF"/>
      <text x="${tx + tw / 2}" y="38" text-anchor="middle" font-family="${SANS}" font-size="11.5" font-weight="700" fill="#0D1117">${esc(nm)}</text>
    </g>\n`;
    tx += tw + 8;
  });

  const stackRows = s.langs
    .map(([lang, pct], i) => {
      const y = 134 + i * 32;
      return `      <text x="22" y="${y}" font-family="${SANS}" font-size="12" font-weight="600" fill="#E6EDF3">${esc(lang)}</text>
      <text x="${W - 22}" y="${y}" text-anchor="end" font-family="${MONO}" font-size="11.5" fill="#8B949E">${pct}%</text>
      <rect x="22" y="${y + 7}" width="${W - 44}" height="6" rx="3" fill="#21262D"/>
      <rect class="grow" style="animation-delay:${delays[2]}s" x="22" y="${y + 7}" width="${r2(((W - 44) * pct) / 100)}" height="6" rx="3" fill="${cols[i % 4]}"/>`;
    })
    .join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="About Saurav Khatri">
  <defs>
    <linearGradient id="cleanBg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#161B22"/><stop offset="100%" stop-color="#0D1117"/>
    </linearGradient>
    <style>
      .tabon, .panel, .grow { animation-duration: ${T}s; animation-iteration-count: infinite; }
      .tabon { opacity: 0; animation-name: tabon; animation-timing-function: linear; }
      .panel { opacity: 0; animation-name: panel; animation-timing-function: linear; }
      .grow { transform-box: fill-box; transform-origin: 0 50%; animation-name: grow; animation-timing-function: ease-out; }
      .prog { transform-box: fill-box; transform-origin: 0 50%; animation: prog ${slot}s linear infinite; }
      @keyframes tabon { 0%, ${r2(end - 0.01)}% { opacity: 1; } ${end}%, 100% { opacity: 0; } }
      @keyframes panel { 0% { opacity: 0; transform: translateY(5px); } 3% { opacity: 1; transform: translateY(0); } ${r2(end - 1)}% { opacity: 1; } ${end}%, 100% { opacity: 0; } }
      @keyframes grow { 0% { transform: scaleX(0); } ${r2(end * 0.25)}%, 100% { transform: scaleX(1); } }
      @keyframes prog { 0% { transform: scaleX(0); } 100% { transform: scaleX(1); } }
    </style>
  </defs>
  <rect x="1.5" y="1.5" width="${W - 3}" height="${H - 3}" rx="14" fill="url(#cleanBg)" stroke="#30363D" stroke-width="1.5"/>
${tabsSvg}
  <rect x="20" y="56" width="${W - 40}" height="1.5" fill="#21262D"/>
  <rect class="prog" x="20" y="56" width="${W - 40}" height="1.5" fill="#6CB6FF"/>

  <g class="panel" style="animation-delay:${delays[0]}s">
    <text x="22" y="96" font-family="${SANS}" font-size="22" font-weight="700" fill="#F0F6FC">${esc(s.name)}</text>
    <text x="22" y="118" font-family="${SANS}" font-size="13" fill="#6CB6FF">@${esc(s.login)} · ${esc(s.location)}</text>
    <line x1="22" y1="136" x2="${W - 22}" y2="136" stroke="#21262D"/>
    <text x="22" y="164" font-family="${SANS}" font-size="12.5" fill="#8B949E">Role   <tspan fill="#E6EDF3" font-weight="600">Uni student &amp; tinkerer</tspan></text>
    <text x="22" y="192" font-family="${SANS}" font-size="12.5" fill="#8B949E">Motto  <tspan fill="#E6EDF3" font-weight="600">Build it. Break it. Fix it.</tspan></text>
    <text x="22" y="220" font-family="${SANS}" font-size="12.5" fill="#8B949E">Quirk  <tspan fill="#E6EDF3" font-weight="600">Automates out of laziness</tspan></text>
    <text x="22" y="274" font-family="${SANS}" font-size="12" font-style="italic" fill="#6E7681">Welcome to my little corner of GitHub.</text>
  </g>

  <g class="panel" style="animation-delay:${delays[1]}s">
    <text x="22" y="92" font-family="${SANS}" font-size="11.5" font-weight="700" letter-spacing="1.5" fill="#8B949E">WHAT I DO</text>
${[
  "Build random cool projects",
  "Automate boring stuff",
  "Web dev, UI/UX &amp; full-stack",
  "Things that didn't need to exist",
]
  .map((txt, i) => `    <circle cx="28" cy="${122 + i * 34}" r="3.5" fill="${cols[i]}"/>
    <text x="42" y="${127 + i * 34}" font-family="${SANS}" font-size="13" fill="#E6EDF3">${txt}</text>`)
  .join("\n")}
    <text x="22" y="274" font-family="${SANS}" font-size="12" font-style="italic" fill="#6E7681">Mostly for fun. Occasionally useful.</text>
  </g>

  <g class="panel" style="animation-delay:${delays[2]}s">
    <text x="22" y="92" font-family="${SANS}" font-size="11.5" font-weight="700" letter-spacing="1.5" fill="#8B949E">TOP LANGUAGES</text>
${stackRows}
    <text x="22" y="274" font-family="${SANS}" font-size="12" fill="#8B949E">Tools: <tspan fill="#E6EDF3">VS Code · Git · Windows Terminal</tspan></text>
  </g>

  <text x="22" y="${H - 18}" font-family="${SANS}" font-size="11" fill="#6E7681">profile.bento</text>
  <text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="${SANS}" font-size="11" fill="#6E7681">auto-switching</text>
</svg>
`;
}

// ───────────────────────────── cards/htop.svg [Cyberpunk Netrunner HUD] ─────────────────────────────
function renderHtop() {
  const W = 350, H = 310;
  const meters = [
    ["UNI", 0.78, 0.97, 2.3, "deadlines"],
    ["CODE", 0.35, 0.82, 1.7, "side quests"],
    ["GAME", 0.5, 0.9, 2.9, "1 more match"],
    ["SLEEP", 0.04, 0.2, 3.7, "critical"],
  ];
  const meterSvg = meters
    .map(([name, , , , note], i) => {
      const y = 66 + i * 20;
      return `    <text x="20" y="${y}" font-size="11" font-weight="700" fill="${C.cyan}">${name}</text>
    <rect x="68" y="${y - 9}" width="174" height="9" fill="#1C2330"/>
    <rect class="meter m${i}" x="68" y="${y - 9}" width="174" height="9" fill="url(#heat)"/>
    <text x="250" y="${y}" font-size="10.5" fill="${C.dim}">${esc(note)}</text>`;
    })
    .join("\n");

  const procs = [
    ["1337", "R", C.green, "97%", "uni-assignments.svc", "surviving semester deadlines"],
    ["2077", "S", C.yellow, "42%", "side-quests.daemon", "got some plans cooking"],
    ["4242", "D", C.red, " 8%", "cyberware-overclock", "needs more RAM (and coffee)"],
    ["0451", "R", C.green, "99%", "coffee.exe", "critical. do not kill."],
  ];
  const rowY = (i) => 178 + i * 21;
  const procSvg = procs
    .map(([pid, st, stc, cpu, cmd], i) => `    <text y="${rowY(i)}" font-size="11" xml:space="preserve"><tspan x="20" fill="${C.dim}">${pid}</tspan><tspan x="60" fill="${stc}" font-weight="700">${st}</tspan><tspan x="80" fill="${C.fg}">${cpu}</tspan><tspan x="118" fill="${C.cyan}">${esc(cmd)}</tspan></text>`)
    .join("\n");
  const notes = procs
    .map((p, i) => `    <text class="note" style="animation-delay:${i === 0 ? 0 : -(8 - i * 2)}s" x="20" y="${H - 22}" font-size="11"><tspan fill="${C.yellow}" font-weight="700">&gt; ${p[0]}</tspan><tspan fill="${C.fg}"> ${esc(p[5])}</tspan></text>`)
    .join("\n");

  const css = meters
    .map(([, a, b, d], i) => `      .m${i} { transform-box: fill-box; transform-origin: 0 50%; animation: m${i} ${d}s ease-in-out infinite alternate; }
      @keyframes m${i} { 0% { transform: scaleX(${a}); } 40% { transform: scaleX(${r2((a + b) / 2 + 0.05)}); } 100% { transform: scaleX(${b}); } }`)
    .join("\n");

  // Chamfered Netrunner HUD shape (top-right & bottom-left cut corners)
  const hudPath = `M 14 2 L ${W - 22} 2 L ${W - 2} 22 L ${W - 2} ${H - 14} L ${W - 14} ${H - 2} L 22 ${H - 2} L 2 ${H - 22} L 2 14 Z`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Netrunner HUD: currently running">
  <defs>
    <linearGradient id="hudBg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#090D14"/><stop offset="100%" stop-color="#101826"/>
    </linearGradient>
    <linearGradient id="heat" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${C.green}"/><stop offset="55%" stop-color="${C.yellow}"/><stop offset="100%" stop-color="${C.red}"/>
    </linearGradient>
    <style>
      text { font-family: ${MONO}; }
${css}
      .sel { animation: sel 8s steps(1, end) infinite; }
      @keyframes sel { 0% { transform: translateY(0); } 25% { transform: translateY(21px); } 50% { transform: translateY(42px); } 75% { transform: translateY(63px); } }
      .note { opacity: 0; animation: note 8s linear infinite; }
      @keyframes note { 0% { opacity: 0; } 1% { opacity: 1; } 24.9% { opacity: 1; } 25%, 100% { opacity: 0; } }
      .pulse { animation: pulse 1.4s steps(1, end) infinite; }
      @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
    </style>
  </defs>
  <path d="${hudPath}" fill="url(#hudBg)" stroke="${C.cyan}" stroke-width="1.6"/>
  <!-- Corner HUD brackets -->
  <path d="M 10 28 L 10 10 L 28 10" fill="none" stroke="${C.yellow}" stroke-width="2"/>
  <path d="M ${W - 10} ${H - 28} L ${W - 10} ${H - 10} L ${W - 28} ${H - 10}" fill="none" stroke="${C.red}" stroke-width="2"/>

  <!-- HUD Header (no terminal traffic lights) -->
  <text x="20" y="30" font-size="11.5" font-weight="700" letter-spacing="1.5" fill="${C.yellow}">NETRUNNER // SYS_MON</text>
  <circle class="pulse" cx="${W - 32}" cy="26" r="4" fill="${C.green}"/>
  <line x1="16" y1="40" x2="${W - 16}" y2="40" stroke="#1E2D3D"/>

${meterSvg}

  <rect x="16" y="146" width="${W - 32}" height="18" fill="${C.cyan}" opacity="0.16"/>
  <text y="159" font-size="10.5" font-weight="700" fill="${C.cyan}" xml:space="preserve"><tspan x="20">PID</tspan><tspan x="60">S</tspan><tspan x="80">CPU</tspan><tspan x="118">PROCESS</tspan></text>
  <g class="sel">
    <rect x="16" y="${rowY(0) - 14}" width="${W - 32}" height="20" fill="${C.yellow}" opacity="0.14"/>
    <rect x="16" y="${rowY(0) - 14}" width="3" height="20" fill="${C.yellow}"/>
  </g>
${procSvg}
  <line x1="16" y1="${H - 42}" x2="${W - 16}" y2="${H - 42}" stroke="#1E2D3D" stroke-dasharray="3 3"/>
${notes}
</svg>
`;
}

// ───────────────────────────── cards/lore.svg [Samurai Sumi-e Plaque] ─────────────────────────────
function renderLore() {
  const W = 510, H = 310, T = 15;
  const levels = { INFO: ["#C9A24B", "報"], WARN: ["#D7372B", "警"], DEBUG: ["#B8A88F", "調"], ERROR: ["#FF4A3D", "斬"] };
  const lines = [
    ["INFO", "loading edgerunners.aesthetic ... ok"],
    ["WARN", "still not over edgerunners. never will be"],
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
      const y = 84 + i * 22;
      css += `      .l${i} { opacity: 0; animation: l${i} ${T}s steps(1, end) infinite; }
      @keyframes l${i} { 0% { opacity: 0; } ${appear[i]}% { opacity: 1; } 94% { opacity: 0; } }\n`;
      const [col, kanji] = levels[lvl];
      const ts = `13:37:${String(1 + i * 2).padStart(2, "0")}`;
      return `    <g class="l${i}">
      <text y="${y}" font-family="${MONO}" font-size="11.5" xml:space="preserve"><tspan x="22" fill="#8C7B6B">${ts}</tspan><tspan x="84" font-family="${SERIF}" font-size="13" fill="${col}" font-weight="700">${kanji}</tspan><tspan x="102" fill="${col}" font-weight="700">${lvl}</tspan><tspan x="148" fill="#EDE3D0">${esc(msg)}</tspan></text>
    </g>`;
    })
    .join("\n");
  css += `      .walk { animation: walk ${T}s steps(1, end) infinite; }
      @keyframes walk { 0% { transform: translateY(0); } ${appear.map((p, i) => `${p}% { transform: translateY(${(i + 1) * 22}px); }`).join(" ")} 94% { transform: translateY(0); } }\n`;

  const petals = [[440, 9, 0], [340, 12, -4], [480, 10, -7], [220, 13, -2], [380, 11, -9], [130, 14, -5]];
  const petalSvg = petals
    .map((_, i) => `    <g class="petal pt${i}"><ellipse cx="0" cy="0" rx="4.5" ry="2.6" fill="#E8A0A8" opacity="0.72"/></g>`)
    .join("\n");
  css += petals
    .map(([x, d, delay], i) => `      .pt${i} { animation: pt${i} ${d}s linear ${delay}s infinite; }
      @keyframes pt${i} { 0% { transform: translate(${x}px, 16px) rotate(0deg); } 50% { transform: translate(${x - 45}px, ${H / 2}px) rotate(200deg); } 100% { transform: translate(${x - 95}px, ${H + 10}px) rotate(400deg); } }`)
    .join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Samurai lore log">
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
    <!-- Enso brush circle + vertical calligraphy -->
    <path d="M 442 155 A 68 68 0 1 1 398 92" fill="none" stroke="#EDE3D0" stroke-width="10" stroke-linecap="round" opacity="0.06"/>
    <text x="478" y="42" font-family="${SERIF}" font-size="24" fill="#D7372B" opacity="0.26" writing-mode="tb">伝説</text>

    <!-- Header (no terminal chrome) -->
    <text x="22" y="34" font-family="${SERIF}" font-size="14" font-weight="700" letter-spacing="2" fill="#C9A24B">武士道 // LORE CHRONICLE</text>
    <text x="${W - 22}" y="34" text-anchor="end" font-family="${MONO}" font-size="11" fill="#8C7B6B">~/games/lore.log</text>
    <path d="M 22 46 Q 150 43 270 46 T ${W - 22} 45" stroke="#D7372B" stroke-width="1.5" fill="none" opacity="0.75"/>

${svgLines}
    <g class="walk"><rect class="cursor" x="22" y="${84 - 10}" width="7" height="12" fill="#D7372B"/></g>
${petalSvg}

    <path d="M 22 ${H - 36} Q 150 ${H - 39} 270 ${H - 36} T ${W - 22} ${H - 37}" stroke="#D7372B" stroke-width="1.2" fill="none" opacity="0.6"/>
    <text x="22" y="${H - 15}" font-family="${MONO}" font-size="11" fill="#B8A88F"><tspan font-family="${SERIF}" fill="#D7372B" font-weight="700">巻物</tspan>  no matter how chromed up, never forget why you tinker</text>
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

// ───────────────────────────── main ─────────────────────────────
const stats = await getStats();
mkdirSync(join(ROOT, "cards"), { recursive: true });
const out = {
  "terminal.svg": renderTerminal(stats),
  "cards/games.svg": renderGames(),
  "cards/about.svg": renderAbout(stats),
  "cards/htop.svg": renderHtop(),
  "cards/lore.svg": renderLore(),
  "cards/footer.svg": renderFooter(stats),
};
for (const [file, svg] of Object.entries(out)) writeFileSync(join(ROOT, file), svg, "utf8");
console.log(`Generated ${Object.keys(out).length} SVGs for ${stats.login}: ${stats.repos} repos, ${stats.stars} stars, langs=${stats.langs.map((l) => l.join(":")).join(", ")}`);
