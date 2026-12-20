#!/usr/bin/env python3
"""Generate an animated Cyberpunk: Edgerunners-themed Linux terminal SVG for GitHub profile."""

from __future__ import annotations

import json
import os
import random
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from html import escape
from pathlib import Path

USERNAME = os.environ.get("GITHUB_USERNAME", "reauctioned")
GITHUB_TOKEN = os.environ.get("GITHUB_TOKEN", "")
OUTPUT_PATH = Path(__file__).resolve().parent.parent / "terminal.svg"

# Default fallback stats (used if offline or rate-limited)
DEFAULT_STATS = {
    "name": "Saurav Khatri",
    "login": "reauctioned",
    "public_repos": 26,
    "followers": 19,
    "following": 23,
    "stars": 82,
    "top_langs": ["JavaScript", "Python", "HTML"],
    "location": "Lalitpur, Nepal (UTC +05:45)",
}

# Exact Cyberpunk: Edgerunners Braille logo
EDGERUNNERS_BRAILLE = [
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
]

GLITCH_CHARS = ("▓", "▒", "░", "#", "%", "$", "@", "⣿", "⣶", "⠿")


def scramble_braille_line(line: str, seed: int) -> str:
    """Replace non-blank Braille cells with cyber-glitch block/ASCII characters."""
    rng = random.Random(seed)
    out = []
    for ch in line:
        if ch != "⠀" and rng.random() < 0.45:
            out.append(rng.choice(GLITCH_CHARS))
        else:
            out.append(ch)
    return "".join(out)


def fetch_github_json(url: str) -> dict | list | None:
    """Fetch JSON from the GitHub REST API."""
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": f"{USERNAME}-profile-terminal",
    }
    if GITHUB_TOKEN:
        headers["Authorization"] = f"Bearer {GITHUB_TOKEN}"

    req = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError):
        return None


def get_live_stats() -> dict:
    """Collect live GitHub profile stats, falling back gracefully if offline."""
    stats = dict(DEFAULT_STATS)

    user_data = fetch_github_json(f"https://api.github.com/users/{USERNAME}")
    if isinstance(user_data, dict) and "login" in user_data:
        stats["name"] = user_data.get("name") or stats["name"]
        stats["login"] = user_data.get("login") or stats["login"]
        stats["public_repos"] = user_data.get("public_repos", stats["public_repos"])
        stats["followers"] = user_data.get("followers", stats["followers"])
        stats["following"] = user_data.get("following", stats["following"])
        if user_data.get("location"):
            stats["location"] = f"{user_data['location']} (UTC +05:45)"

    repos_data = fetch_github_json(
        f"https://api.github.com/users/{USERNAME}/repos?per_page=100&type=owner"
    )
    if isinstance(repos_data, list):
        total_stars = sum(r.get("stargazers_count", 0) for r in repos_data)
        lang_counts: dict[str, int] = {}
        for r in repos_data:
            lang = r.get("language")
            if lang:
                lang_counts[lang] = lang_counts.get(lang, 0) + 1
        top_langs = [
            lang
            for lang, _ in sorted(lang_counts.items(), key=lambda x: x[1], reverse=True)[:3]
        ]
        stats["stars"] = total_stars
        if top_langs:
            stats["top_langs"] = top_langs

    return stats


def render_svg(stats: dict) -> str:
    """Render the complete animated terminal SVG."""
    npt = timezone(timedelta(hours=5, minutes=45))
    now_str = datetime.now(npt).strftime("%Y-%m-%d %H:%M NPT")

    name = escape(str(stats["name"]))
    login = escape(str(stats["login"]))
    repos = escape(str(stats["public_repos"]))
    stars = escape(str(stats["stars"]))
    followers = escape(str(stats["followers"]))
    following = escape(str(stats["following"]))
    location = escape(str(stats["location"]))
    langs = escape(" / ".join(stats["top_langs"]))

    # Build main Braille art + 2 cyber-glitch/scramble layers
    main_lines = []
    glitch_a_lines = []
    glitch_b_lines = []
    start_y = 88
    line_height = 14.5
    for idx, line in enumerate(EDGERUNNERS_BRAILLE):
        y = f"{start_y + idx * line_height:.1f}"
        color = "#FCEE09" if idx < 13 else "#00F0FF"
        main_lines.append(
            f'    <text x="24" y="{y}" fill="{color}" class="ascii" xml:space="preserve">{escape(line)}</text>'
        )
        glitch_a = scramble_braille_line(line, seed=100 + idx)
        glitch_b = scramble_braille_line(line, seed=200 + idx)
        glitch_a_lines.append(
            f'    <text x="24" y="{y}" fill="#00F0FF" class="ascii" xml:space="preserve">{escape(glitch_a)}</text>'
        )
        glitch_b_lines.append(
            f'    <text x="24" y="{y}" fill="#FF003C" class="ascii" xml:space="preserve">{escape(glitch_b)}</text>'
        )

    ascii_svg = "\n".join(main_lines)
    glitch_a_svg = "\n".join(glitch_a_lines)
    glitch_b_svg = "\n".join(glitch_b_lines)

    # Neofetch key-value rows on the right side
    info_rows = [
        ("Name", f"{name} ({login})"),
        ("OS", "Arch Linux x86_64 // Night City"),
        ("Host", location),
        ("Kernel", "uni-grind-2026.12-lts"),
        ("Uptime", "coffee-powered, 24/7"),
        ("CPU", f"{repos} Public Repos (x86_64)"),
        ("GPU", f"{stars} Stars Earned // Overclocked"),
        ("Memory", f"{followers} Followers / {following} Following"),
        ("Shell", f"zsh 5.9 ({langs})"),
        ("Editor", "Neovim + VS Code"),
        ("Quirk", "Automating stuff out of pure laziness"),
        ("Playing", "Cyberpunk / Retro / Indie"),
    ]

    info_svg_lines = []
    info_x = 340
    info_start_y = 128
    info_step = 22
    for idx, (key, val) in enumerate(info_rows):
        y = info_start_y + idx * info_step
        info_svg_lines.append(
            f'    <text x="{info_x}" y="{y}" class="info">'
            f'<tspan fill="#00F0FF" font-weight="700">{escape(key)}</tspan>'
            f'<tspan fill="#6E7681">: </tspan>'
            f'<tspan fill="#E6EDF3">{val}</tspan>'
            f"</text>"
        )
    info_svg = "\n".join(info_svg_lines)

    # Classic neofetch color palette swatches
    palette_colors = [
        "#0D1117", "#FF003C", "#00FF9C", "#FCEE09",
        "#00F0FF", "#BD00FF", "#FF6B00", "#E6EDF3",
    ]
    swatches = []
    swatch_y = info_start_y + len(info_rows) * info_step + 10
    for idx, hex_color in enumerate(palette_colors):
        sx = info_x + idx * 28
        swatches.append(
            f'    <rect x="{sx}" y="{swatch_y}" width="24" height="14" rx="2" fill="{hex_color}" />'
        )
    swatches_svg = "\n".join(swatches)

    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="880" height="500" viewBox="0 0 880 500" role="img" aria-label="{login} Linux Terminal Profile">
  <defs>
    <linearGradient id="cyberBorder" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FCEE09" />
      <stop offset="50%" stop-color="#00F0FF" />
      <stop offset="100%" stop-color="#FF003C" />
    </linearGradient>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#0B0E14" />
      <stop offset="100%" stop-color="#111622" />
    </linearGradient>
    <filter id="neonGlow" x="-10%" y="-10%" width="120%" height="120%">
      <feGaussianBlur stdDeviation="1.4" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <style>
      .title {{
        font-family: 'JetBrains Mono', 'Fira Code', 'Cascadia Code', Consolas, monospace;
        font-size: 12px;
        fill: #8B949E;
      }}
      .prompt {{
        font-family: 'JetBrains Mono', 'Fira Code', 'Cascadia Code', Consolas, monospace;
        font-size: 13.5px;
      }}
      .ascii {{
        font-family: 'JetBrains Mono', 'Fira Code', 'Cascadia Code', Consolas, monospace;
        font-size: 13px;
        font-weight: 700;
      }}
      .header {{
        font-family: 'JetBrains Mono', 'Fira Code', 'Cascadia Code', Consolas, monospace;
        font-size: 15px;
        font-weight: 700;
      }}
      .info {{
        font-family: 'JetBrains Mono', 'Fira Code', 'Cascadia Code', Consolas, monospace;
        font-size: 13px;
      }}
      .meta {{
        font-family: 'JetBrains Mono', 'Fira Code', 'Cascadia Code', Consolas, monospace;
        font-size: 11px;
        fill: #6E7681;
      }}
      .cursor {{
        animation: blink 1.1s steps(1, end) infinite;
      }}
      .logo-main {{
        animation: mainFlicker 3.6s steps(1, end) infinite;
      }}
      .logo-scramble-a {{
        opacity: 0;
        animation: scrambleA 3.6s steps(1, end) infinite;
      }}
      .logo-scramble-b {{
        opacity: 0;
        animation: scrambleB 3.6s steps(1, end) infinite;
      }}
      @keyframes blink {{
        0%, 49% {{ opacity: 1; }}
        50%, 100% {{ opacity: 0; }}
      }}
      @keyframes mainFlicker {{
        0%, 84%, 92%, 100% {{ opacity: 1; }}
        85%, 91% {{ opacity: 0.25; }}
      }}
      @keyframes scrambleA {{
        0%, 84%, 88%, 100% {{ opacity: 0; transform: translate(0, 0); }}
        85%, 87% {{ opacity: 0.9; transform: translate(-3px, 0); }}
      }}
      @keyframes scrambleB {{
        0%, 88%, 92%, 100% {{ opacity: 0; transform: translate(0, 0); }}
        89%, 91% {{ opacity: 0.85; transform: translate(3px, 1px); }}
      }}
    </style>
  </defs>

  <!-- Outer Terminal Frame -->
  <rect x="2" y="2" width="876" height="496" rx="12" fill="url(#bgGrad)" stroke="url(#cyberBorder)" stroke-width="2" />

  <!-- Terminal Titlebar -->
  <path d="M2 14 Q2 2 14 2 L866 2 Q878 2 878 14 L878 36 L2 36 Z" fill="#161B22" />
  <line x1="2" y1="36" x2="878" y2="36" stroke="#30363D" stroke-width="1" />

  <!-- Window Controls -->
  <circle cx="22" cy="19" r="6" fill="#FF5F56" />
  <circle cx="42" cy="19" r="6" fill="#FFBD2E" />
  <circle cx="62" cy="19" r="6" fill="#27C93F" />
  <text x="440" y="23" text-anchor="middle" class="title">{login}@nightcity: ~ — fastfetch</text>

  <!-- Top Command Prompt -->
  <text x="24" y="64" class="prompt">
    <tspan fill="#FCEE09" font-weight="700">{login}</tspan><tspan fill="#6E7681">@</tspan><tspan fill="#00F0FF" font-weight="700">nightcity</tspan><tspan fill="#6E7681">:~$</tspan> <tspan fill="#E6EDF3">fastfetch --logo edgerunners</tspan>
  </text>

  <!-- Edgerunners Braille Art + Dynamic Cyber-Scramble Layers -->
  <g class="logo-scramble-a">
{glitch_a_svg}
  </g>
  <g class="logo-scramble-b">
{glitch_b_svg}
  </g>
  <g filter="url(#neonGlow)" class="logo-main">
{ascii_svg}
  </g>

  <!-- Right Column Header -->
  <text x="340" y="96" class="header">
    <tspan fill="#FCEE09">{login}</tspan><tspan fill="#6E7681">@</tspan><tspan fill="#FF003C">nightcity</tspan>
  </text>
  <text x="340" y="110" class="info" fill="#30363D">─────────────────────────────</text>

  <!-- System / Profile Specs -->
{info_svg}

  <!-- Color Palette Swatches -->
{swatches_svg}

  <!-- Bottom Active Prompt + Blinking Cursor -->
  <text x="24" y="476" class="prompt">
    <tspan fill="#FCEE09" font-weight="700">{login}</tspan><tspan fill="#6E7681">@</tspan><tspan fill="#00F0FF" font-weight="700">nightcity</tspan><tspan fill="#6E7681">:~$</tspan>
  </text>
  <rect x="228" y="463" width="9" height="16" fill="#FCEE09" class="cursor" />

  <!-- Sync Timestamp -->
  <text x="856" y="476" text-anchor="end" class="meta">sync: {escape(now_str)}</text>
</svg>
'''


def main() -> None:
    stats = get_live_stats()
    svg = render_svg(stats)
    OUTPUT_PATH.write_text(svg, encoding="utf-8")
    print(f"Generated {OUTPUT_PATH} for {stats['login']} ({stats['public_repos']} repos, {stats['stars']} stars)")


if __name__ == "__main__":
    main()
