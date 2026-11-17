"""Generate the prototype's own SVG artwork.

Replaces the reference prototype's assets that are NOT covered by its MIT license
(official card designs, document strips, the coat of arms / app icon, photos of people)
with original, deliberately non-official graphics.

Usage: python3 -I narzedzia/grafiki.py prototyp/assets
"""
import sys
from pathlib import Path

OUT = Path(sys.argv[1])

# Card palettes: (start, end, accent). Hues roughly follow the reference so overlaid
# white text keeps its contrast, but the artwork itself is original.
CARDS = {
    "mdowod": ("#2f5bd3", "#5b3fc4", "#7fa2ff"),
    "kdr": ("#6b3fb8", "#9b4fc9", "#c79bff"),
    "prawo-jazdy": ("#a8326e", "#6e3aa8", "#ff8fc0"),
    "pojazdy": ("#e2892b", "#c4572a", "#ffd08a"),
    "legitymacja": ("#1f8a7a", "#2a5fa8", "#8be8d6"),
    "suweren": ("#b3132f", "#5a1f8c", "#ff9aa9"),
}

# Small generic glyph in the top-right corner of each card (never the coat of arms).
GLYPHS = {
    "mdowod": '<circle cx="0" cy="-3" r="5"/><path d="M-9 10c1.8-5 5-7.5 9-7.5s7.2 2.5 9 7.5"/>',
    "kdr": '<circle cx="-5" cy="-4" r="3.6"/><circle cx="5" cy="-4" r="3.6"/><path d="M-12 9c1-4 3.6-6 7-6s6 2 7 6M-2 9c1-4 3.6-6 7-6s6 2 7 6"/>',
    "prawo-jazdy": '<circle cx="0" cy="0" r="10"/><circle cx="0" cy="0" r="2.6"/><path d="M0 -10v7.4M-8.7 5l6.4-3.7M8.7 5l-6.4-3.7"/>',
    "pojazdy": '<path d="M-11 5v-4l3-7h16l3 7v4zM-12 5h24v3h-24z"/><circle cx="-6" cy="2" r="1.2"/><circle cx="6" cy="2" r="1.2"/>',
    "legitymacja": '<path d="M-12 -2 0 -8l12 6-12 6z"/><path d="M-7 1v5c2 2 4.5 3 7 3s5-1 7-3V1"/>',
    "suweren": '<text x="0" y="8" text-anchor="middle" font-family="Georgia,serif" font-size="24" font-weight="700" fill="#fff" stroke="none">§</text>',
}


def card(name: str, w: int = 600, h: int = 400) -> str:
    a, b, c = CARDS[name]
    g = GLYPHS[name]
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">
<defs>
 <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient>
 <radialGradient id="r" cx=".85" cy=".1" r=".8"><stop offset="0" stop-color="{c}" stop-opacity=".45"/><stop offset="1" stop-color="{c}" stop-opacity="0"/></radialGradient>
</defs>
<rect width="{w}" height="{h}" fill="url(#g)"/>
<rect width="{w}" height="{h}" fill="url(#r)"/>
<g fill="none" stroke="#fff" stroke-opacity=".10" stroke-width="2">
 <path d="M-20 {h*.78:.0f} C {w*.25:.0f} {h*.58:.0f}, {w*.55:.0f} {h*.98:.0f}, {w+20} {h*.62:.0f}"/>
 <path d="M-20 {h*.86:.0f} C {w*.3:.0f} {h*.68:.0f}, {w*.6:.0f} {h*1.05:.0f}, {w+20} {h*.72:.0f}"/>
 <path d="M-20 {h*.94:.0f} C {w*.35:.0f} {h*.78:.0f}, {w*.65:.0f} {h*1.1:.0f}, {w+20} {h*.82:.0f}"/>
</g>
<g transform="translate({w-52} 48)">
 <circle r="26" fill="#fff" fill-opacity=".16"/>
 <g fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">{g}</g>
</g>
</svg>
"""


def strip(name: str, w: int = 400, h: int = 100) -> str:
    a, b, c = CARDS[name]
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient></defs>
<rect width="{w}" height="{h}" fill="url(#g)"/>
<path d="M{w*.55:.0f} {h} C {w*.7:.0f} {h*.3:.0f}, {w*.85:.0f} {h*.7:.0f}, {w} 0 V {h} Z" fill="{c}" fill-opacity=".18"/>
</svg>
"""


# Illustrated avatars instead of photos of real people.
AVATARS = {
    "marta": ("#f3d6c4", "#5a3a2a", "long", "#7c4dbd"),
    "jan": ("#e9c6ad", "#3b2c22", "short", "#2f5bd3"),
    "ewa": ("#f1d2bd", "#9a9a9a", "bob", "#1f8a7a"),
    "kacper": ("#efcfb8", "#c79a4a", "short", "#e2892b"),
}


def avatar(skin: str, hair: str, style: str, shirt: str) -> str:
    hair_back = {
        "long": f'<path d="M58 92c-6-40 18-64 42-64s48 24 42 64c-2 18 4 34 8 46H50c4-12 10-28 8-46z" fill="{hair}"/>',
        "bob": f'<path d="M56 98c-4-42 18-66 44-66s48 24 44 66c-1 8-4 14-8 18H64c-4-4-7-10-8-18z" fill="{hair}"/>',
        "short": "",
    }[style]
    hair_front = {
        "long": f'<path d="M64 76c6-22 22-32 36-32s34 10 38 34c-14-10-30-14-44-14-12 0-22 4-30 12z" fill="{hair}"/>',
        "bob": f'<path d="M62 80c4-24 22-36 38-36s34 12 38 36c-10-10-24-16-38-16s-28 6-38 16z" fill="{hair}"/>',
        "short": f'<path d="M64 80c0-26 18-40 36-40s36 14 36 40c-6-10-20-18-36-18s-30 8-36 18z" fill="{hair}"/>',
    }[style]
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 262" width="200" height="262">
<rect width="200" height="262" fill="#e9eef5"/>
{hair_back}
<path d="M30 262c4-44 34-70 70-70s66 26 70 70z" fill="{shirt}"/>
<path d="M86 172h28v26c-4 6-9 9-14 9s-10-3-14-9z" fill="{skin}"/>
<ellipse cx="100" cy="112" rx="36" ry="44" fill="{skin}"/>
{hair_front}
<g fill="#2b2b33"><ellipse cx="87" cy="114" rx="3.2" ry="3.8"/><ellipse cx="113" cy="114" rx="3.2" ry="3.8"/></g>
<path d="M90 136c6 5 14 5 20 0" fill="none" stroke="#a5523f" stroke-width="3" stroke-linecap="round"/>
</svg>
"""


# Own app mark: a paragraph sign in a rounded square (not the coat of arms, not the official icon).
MARK = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d4183c"/><stop offset="1" stop-color="#6a1f8f"/></linearGradient></defs>
<rect width="64" height="64" rx="16" fill="url(#g)"/>
<text x="32" y="46" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-size="40" font-weight="700" fill="#fff">§</text>
</svg>
"""

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for n in CARDS:
        (OUT / f"karta-{n}.svg").write_text(card(n))
        (OUT / f"pasek-{n}.svg").write_text(strip(n))
    for n, spec in AVATARS.items():
        (OUT / f"awatar-{n}.svg").write_text(avatar(*spec))
    (OUT / "znak.svg").write_text(MARK)
    print("written to", OUT)
