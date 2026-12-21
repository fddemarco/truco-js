# /// script
# requires-python = ">=3.12"
# ///
"""Draw the Cabulera avatar (base, portrait and the eight señas) as SVG, from scratch.

Unlike the other characters, made with an image model (`docs/art-prompts.md`), Cabulera is
vector art written by this script. One drawing of the whole bust in a 512-wide space: the head
frame shared by base and señas is one viewBox of it, the portrait a taller one. Only the face
changes between variants, so the head never moves when a seña plays.

    uv run tools/art/cabulera.py [out dir]     (default: assets/avatars/cabulera)

then `cd frontend && pnpm import-art --partial` writes the WebPs to static/avatars/cabulera/.
Right and left are hers (Anexo C.1): her right is the image's left.
"""

# The drawing is SVG markup in f-strings: one element per line reads better than wrapped.
# ruff: noqa: E501

import sys
from pathlib import Path

INK = "#2b2b2b"
SKIN, SKIN_SH = "#f8dcc2", "#ecc19f"
BLUSH = "#f2928f"
HAIR, HAIR_SH, HAIR_HI = "#9a4a2a", "#7a3720", "#c06a3e"
BROW = "#4a2617"
IRIS, PUPIL = "#5a3a22", "#241510"
KNIT, KNIT_SH = "#2f5fb3", "#244a8e"
CREAM, CREAM_SH = "#f4ecdc", "#e2d6bf"
RED, RED_SH = "#d8352c", "#a8231c"
GREEN, GREEN_SH = "#43a556", "#2f7d3f"
GOLD, GOLD_SH = "#e0b43a", "#b88a1e"
CARD, CARD_LINE = "#7d1d22", "#b4524f"
MOUTH = "#5c1f26"
TONGUE = "#e8787a"
LIP = "#e37f86"

W = 6  # main outline width

CX, CY, RX, RY = 256, 292, 134, 128  # head
EYE_L, EYE_R, EYE_Y = 206, 306, 310  # eye centres (image left / right)
MOUTH_Y = 370


def head_defs() -> str:
    return f"""
  <clipPath id="head"><ellipse cx="{CX}" cy="{CY}" rx="{RX}" ry="{RY}"/></clipPath>
  <clipPath id="torso"><path d="{TORSO}"/></clipPath>
"""


TORSO = (
    "M 150 468 Q 256 446 362 468 Q 402 480 410 524 L 424 780 L 88 780 L 102 524 Q 110 480 150 468 Z"
)


def bun(x: float, y: float) -> str:
    return f"""
  <circle cx="{x}" cy="{y}" r="56" fill="{HAIR}" stroke="{INK}" stroke-width="{W}"/>
  <path d="M {x - 30} {y + 22} Q {x - 34} {y - 22} {x + 2} {y - 34}" fill="none" stroke="{HAIR_SH}" stroke-width="5" stroke-linecap="round"/>
  <path d="M {x - 8} {y + 30} Q {x + 30} {y + 20} {x + 34} {y - 14}" fill="none" stroke="{HAIR_SH}" stroke-width="5" stroke-linecap="round"/>
  <path d="M {x + 12} {y - 38} Q {x + 30} {y - 30} {x + 38} {y - 14}" fill="none" stroke="{HAIR_HI}" stroke-width="4" stroke-linecap="round"/>
"""


def ribbon(x: float, y: float, flip: int) -> str:
    """A cinta roja bow tied round the bun's base; flip=1 tails to the right, -1 to the left."""
    f = flip
    st = f'stroke="{INK}" stroke-width="4.5" stroke-linejoin="round"'
    return f"""
  <path d="M {x} {y} L {x + 10 * f} {y + 30} L {x + 20 * f} {y + 24} Z" fill="{RED_SH}" {st}/>
  <path d="M {x} {y} L {x - 8 * f} {y + 32} L {x + 4 * f} {y + 30} Z" fill="{RED}" {st}/>
  <path d="M {x} {y} C {x - 22} {y - 30} {x - 46} {y - 10} {x - 36} {y + 8} C {x - 28} {y + 18} {x - 10} {y + 6} {x} {y} Z" fill="{RED}" {st}/>
  <path d="M {x} {y} C {x + 22} {y - 30} {x + 46} {y - 10} {x + 36} {y + 8} C {x + 28} {y + 18} {x + 10} {y + 6} {x} {y} Z" fill="{RED}" {st}/>
  <path d="M {x - 30} {y - 2} Q {x - 18} {y - 8} {x - 8} {y}" fill="none" stroke="{RED_SH}" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M {x + 30} {y - 2} Q {x + 18} {y - 8} {x + 8} {y}" fill="none" stroke="{RED_SH}" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M {x - 22} {y - 16} Q {x - 16} {y - 20} {x - 10} {y - 16}" fill="none" stroke="#ff8a80" stroke-width="3" stroke-linecap="round"/>
  <ellipse cx="{x}" cy="{y}" rx="9" ry="9" fill="{RED}" {st}/>
"""


def clover(x: float, y: float) -> str:
    leaves = "".join(
        f'<ellipse cx="{x + dx}" cy="{y + dy}" rx="11" ry="11" fill="{GREEN}" stroke="{INK}" stroke-width="4"/>'
        for dx, dy in [(-10, -10), (10, -10), (-10, 10), (10, 10)]
    )
    return f"""
  <path d="M {x + 2} {y + 4} Q {x + 10} {y + 22} {x + 4} {y + 32}" fill="none" stroke="{INK}" stroke-width="7" stroke-linecap="round"/>
  <path d="M {x + 2} {y + 4} Q {x + 10} {y + 22} {x + 4} {y + 32}" fill="none" stroke="{GREEN_SH}" stroke-width="3" stroke-linecap="round"/>
  {leaves}
  <circle cx="{x}" cy="{y}" r="4" fill="{GREEN_SH}"/>
  <path d="M {x - 14} {y - 12} Q {x - 10} {y - 16} {x - 6} {y - 14}" fill="none" stroke="#8fd19b" stroke-width="2.5" stroke-linecap="round"/>
"""


HAIR_PATH = (
    "M 118 356 "
    "C 96 262 140 150 256 146 "
    "C 372 150 416 262 394 356 "
    "Q 386 362 378 352 "
    "C 382 300 374 248 354 222 "
    "Q 340 236 320 220 "
    "Q 300 234 280 212 "
    "Q 268 222 256 216 "
    "Q 244 222 232 212 "
    "Q 212 234 192 220 "
    "Q 172 236 158 222 "
    "C 138 248 130 300 134 352 "
    "Q 126 362 118 356 Z"
)


def hair() -> str:
    return f"""
  <path d="{HAIR_PATH}" fill="{HAIR}" stroke="{INK}" stroke-width="{W}" stroke-linejoin="round"/>
  <path d="M 256 152 Q 252 186 256 214" fill="none" stroke="{HAIR_SH}" stroke-width="5" stroke-linecap="round"/>
  <path d="M 208 168 Q 180 190 172 214" fill="none" stroke="{HAIR_SH}" stroke-width="5" stroke-linecap="round"/>
  <path d="M 304 168 Q 332 190 340 214" fill="none" stroke="{HAIR_SH}" stroke-width="5" stroke-linecap="round"/>
  <path d="M 150 250 Q 136 290 140 340" fill="none" stroke="{HAIR_SH}" stroke-width="5" stroke-linecap="round"/>
  <path d="M 362 250 Q 376 290 372 340" fill="none" stroke="{HAIR_SH}" stroke-width="5" stroke-linecap="round"/>
  <path d="M 218 166 Q 236 160 248 162" fill="none" stroke="{HAIR_HI}" stroke-width="5" stroke-linecap="round"/>
  <path d="M 172 190 Q 180 180 192 174" fill="none" stroke="{HAIR_HI}" stroke-width="5" stroke-linecap="round"/>
"""


def face_skin() -> str:
    return f"""
  <ellipse cx="{CX}" cy="{CY}" rx="{RX}" ry="{RY}" fill="{SKIN_SH}"/>
  <g clip-path="url(#head)"><ellipse cx="{CX - 12}" cy="{CY - 12}" rx="{RX}" ry="{RY}" fill="{SKIN}"/></g>
  <ellipse cx="{CX}" cy="{CY}" rx="{RX}" ry="{RY}" fill="none" stroke="{INK}" stroke-width="{W}"/>
"""


def blush(lift: float = 0, side: str = "both") -> str:
    out = ""
    for x, s in [(172, "l"), (340, "r")]:
        dy = lift if side in ("both", s) else 0
        y = 352 - dy
        out += f'<ellipse cx="{x}" cy="{y}" rx="20" ry="11" fill="{BLUSH}" opacity="0.55"/>'
        out += "".join(
            f'<path d="M {x + d - 3} {y + 4} L {x + d + 3} {y - 4}" stroke="#e0706c" stroke-width="2.5" stroke-linecap="round" opacity="0.8"/>'
            for d in (-8, 0, 8)
        )
    return out


def eye_open(
    x: float, side: str, open_y: float = 1.0, look: tuple = (0, 0), squint: float = 0
) -> str:
    """An open eye. side 'l' or 'r' (image side) for the lash flick. squint lifts the lower lid."""
    rx, ry = 24, 29 * open_y
    y = EYE_Y
    out_dir = -1 if side == "l" else 1
    cid = f"eye{side}"
    ix, iy = x + look[0], y + 4 + look[1]
    lid = ""
    if squint:
        lid = (
            f'<path d="M {x - rx - 4} {y + ry + 6} Q {x} {y + ry - squint - 8} {x + rx + 4} {y + ry + 6} '
            f'L {x + rx + 4} {y + ry + 20} L {x - rx - 4} {y + ry + 20} Z" fill="{SKIN}"/>'
            f'<path d="M {x - rx + 2} {y + ry - squint * 0.55} Q {x} {y + ry - squint - 6} {x + rx - 2} {y + ry - squint * 0.55}" '
            f'fill="none" stroke="{INK}" stroke-width="4.5" stroke-linecap="round"/>'
        )
    return f"""
  <clipPath id="{cid}"><ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}"/></clipPath>
  <ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="#ffffff"/>
  <g clip-path="url(#{cid})">
    <ellipse cx="{ix}" cy="{iy}" rx="16" ry="19" fill="{IRIS}"/>
    <ellipse cx="{ix}" cy="{iy + 2}" rx="9" ry="11" fill="{PUPIL}"/>
    <circle cx="{ix - 6}" cy="{iy - 7}" r="6" fill="#ffffff"/>
    <circle cx="{ix + 6}" cy="{iy + 7}" r="2.8" fill="#ffffff"/>
    <path d="M {x - rx} {y - ry + 6} Q {x} {y - ry - 6} {x + rx} {y - ry + 6} L {x + rx} {y - ry + 12} Q {x} {y - ry + 2} {x - rx} {y - ry + 12} Z" fill="#000" opacity="0.08"/>
    {lid}
  </g>
  <ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="none" stroke="{INK}" stroke-width="4.5"/>
  <path d="M {x - rx - 3} {y - 4} Q {x - rx + 2} {y - ry - 2} {x} {y - ry - 1} Q {x + rx - 2} {y - ry - 2} {x + rx + 3} {y - 4}" fill="none" stroke="{INK}" stroke-width="7" stroke-linecap="round"/>
  <path d="M {x + out_dir * (rx - 2)} {y - ry * 0.55} L {x + out_dir * (rx + 10)} {y - ry * 0.55 - 9}" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>
"""


def eye_wink(x: float, side: str) -> str:
    """A closed eye: an upward arch with a lash at the outer end."""
    y = EYE_Y + 6
    out_dir = -1 if side == "l" else 1
    return f"""
  <path d="M {x - 26} {y + 6} Q {x} {y - 22} {x + 26} {y + 6}" fill="none" stroke="{INK}" stroke-width="7" stroke-linecap="round"/>
  <path d="M {x + out_dir * 24} {y + 2} L {x + out_dir * 36} {y - 6}" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>
  <path d="M {x + out_dir * 22} {y + 8} L {x + out_dir * 34} {y + 10}" stroke="{INK}" stroke-width="4.5" stroke-linecap="round"/>
"""


def brow(x: float, side: str, lift: float = 0, arch: float = 0, tilt: float = 0) -> str:
    """tilt > 0 lowers the inner end (a frown)."""
    s = -1 if side == "l" else 1  # direction to the outer end
    y = EYE_Y - 48 - lift
    inner = (x - s * 22, y + 2 + tilt)
    outer = (x + s * 24, y + 4 - tilt * 0.3)
    mid = (x + s * 2, y - 10 - arch)
    return (
        f'<path d="M {inner[0]} {inner[1]} Q {mid[0]} {mid[1]} {outer[0]} {outer[1]}" '
        f'fill="none" stroke="{BROW}" stroke-width="8.5" stroke-linecap="round"/>'
    )


def nose(dy: float = 0) -> str:
    return (
        f'<path d="M 252 {336 + dy} Q 266 {344 + dy} 254 {351 + dy}" fill="none" '
        f'stroke="#a8684c" stroke-width="5" stroke-linecap="round"/>'
    )


def mouth_smile() -> str:
    return f'<path d="M 230 {MOUTH_Y - 4} Q 256 {MOUTH_Y + 14} 282 {MOUTH_Y - 4}" fill="none" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>'


def mouth_slide(side: str) -> str:
    """The mouth pulled toward one side of the image: that corner moves out and up."""
    if side == "l":
        line = f"M 200 {MOUTH_Y - 20} Q 224 {MOUTH_Y + 16} 278 {MOUTH_Y}"
        dimple = f"M 198 {MOUTH_Y - 28} Q 193 {MOUTH_Y - 21} 197 {MOUTH_Y - 13}"
    else:
        line = f"M 234 {MOUTH_Y} Q 288 {MOUTH_Y + 16} 312 {MOUTH_Y - 20}"
        dimple = f"M 314 {MOUTH_Y - 28} Q 319 {MOUTH_Y - 21} 315 {MOUTH_Y - 13}"
    return (
        f'<path d="{line}" fill="none" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>'
        f'<path d="{dimple}" fill="none" stroke="{INK}" stroke-width="4" stroke-linecap="round"/>'
    )


def mouth_bite() -> str:
    """Four upper front teeth showing: the bite on the lower lip."""
    y = MOUTH_Y - 2
    teeth = "".join(
        f'<path d="M {x} {y} L {x} {y + 13}" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>'
        for x in (246, 256, 266)
    )
    return f"""
  <path d="M 236 {y - 1} L 276 {y - 1} L 275 {y + 12} Q 256 {y + 16} 237 {y + 12} Z" fill="#ffffff" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>
  {teeth}
"""


def mouth_pucker() -> str:
    y = MOUTH_Y + 2
    return f"""
  <path d="M 256 {y - 15} C 272 {y - 17} 276 {y - 3} 268 {y} C 278 {y + 5} 272 {y + 18} 256 {y + 16} C 240 {y + 18} 234 {y + 5} 244 {y} C 236 {y - 3} 240 {y - 17} 256 {y - 15} Z" fill="{LIP}" stroke="{INK}" stroke-width="5.5" stroke-linejoin="round"/>
  <path d="M 246 {y + 1} Q 256 {y - 3} 266 {y + 1}" fill="none" stroke="{INK}" stroke-width="4" stroke-linecap="round"/>
  <path d="M 249 {y - 8} Q 252 {y - 10} 256 {y - 10}" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" opacity="0.8"/>
  <path d="M 228 {y - 4} Q 226 {y + 1} 228 {y + 6}" fill="none" stroke="{INK}" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M 284 {y - 4} Q 286 {y + 1} 284 {y + 6}" fill="none" stroke="{INK}" stroke-width="3.5" stroke-linecap="round"/>
"""


def mouth_open() -> str:
    y = MOUTH_Y + 4
    return f"""
  <clipPath id="mo"><ellipse cx="256" cy="{y}" rx="17" ry="21"/></clipPath>
  <ellipse cx="256" cy="{y}" rx="17" ry="21" fill="{MOUTH}"/>
  <ellipse cx="256" cy="{y + 18}" rx="14" ry="11" fill="{TONGUE}" clip-path="url(#mo)"/>
  <ellipse cx="256" cy="{y}" rx="17" ry="21" fill="none" stroke="{INK}" stroke-width="5.5"/>
"""


def mouth_flat() -> str:
    return f'<path d="M 234 {MOUTH_Y} Q 256 {MOUTH_Y + 6} 278 {MOUTH_Y}" fill="none" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>'


def wrinkles() -> str:
    lines = [
        "M 242 312 Q 248 306 254 312",
        "M 258 312 Q 264 306 270 312",
        "M 246 324 Q 256 318 266 324",
    ]
    out = "".join(
        f'<path d="{d}" fill="none" stroke="#d29a78" stroke-width="4" stroke-linecap="round"/>'
        for d in lines
    )
    # nostril flare lines on both sides of the nose
    return out


def face(variant: str) -> str:
    brows_ = brow(EYE_L, "l") + brow(EYE_R, "r")
    eyes = eye_open(EYE_L, "l") + eye_open(EYE_R, "r")
    nose_ = nose()
    mouth = mouth_smile()
    blush_ = blush()
    extra = ""
    if variant == "sena_01":
        brows_ = brow(EYE_L, "l", lift=24, arch=8) + brow(EYE_R, "r", lift=24, arch=8)
        eyes = eye_open(EYE_L, "l", open_y=1.12) + eye_open(EYE_R, "r", open_y=1.12)
    elif variant == "sena_02":
        brows_ = brow(EYE_L, "l", lift=-6, tilt=2) + brow(EYE_R, "r", lift=4, arch=3)
        eyes = eye_wink(EYE_L, "l") + eye_open(EYE_R, "r")
        blush_ = blush(lift=6, side="l")
    elif variant == "sena_03":
        mouth = mouth_slide("l")
        blush_ = blush(lift=6, side="l")
    elif variant == "sena_04":
        mouth = mouth_slide("r")
        blush_ = blush(lift=6, side="r")
    elif variant == "sena_05":
        mouth = mouth_bite()
    elif variant == "sena_06":
        mouth = mouth_pucker()
    elif variant == "sena_07":
        mouth = mouth_open()
    elif variant == "sena_12":
        brows_ = brow(EYE_L, "l", lift=-8, tilt=8) + brow(EYE_R, "r", lift=-8, tilt=8)
        eyes = eye_open(EYE_L, "l", squint=12) + eye_open(EYE_R, "r", squint=12)
        nose_ = nose(dy=-4)
        mouth = mouth_flat()
        blush_ = blush(lift=8)
        extra = wrinkles()
    return blush_ + brows_ + eyes + nose_ + extra + mouth


def torso() -> str:
    return f"""
  <path d="{TORSO}" fill="{KNIT_SH}" stroke="none"/>
  <g clip-path="url(#torso)"><path d="{TORSO}" fill="{KNIT}" stroke="none" transform="translate(-16 -4)"/></g>
  <path d="M 214 458 Q 256 450 298 458 L 256 560 Z" fill="{CREAM}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>
  <path d="M 222 462 Q 256 470 290 462" fill="none" stroke="{CREAM_SH}" stroke-width="5" stroke-linecap="round"/>
  <path d="M 256 560 L 256 780" stroke="{INK}" stroke-width="5"/>
  <path d="{TORSO}" fill="none" stroke="{INK}" stroke-width="{W}" stroke-linejoin="round"/>
  <path d="M 214 458 L 256 560 L 298 458" fill="none" stroke="{KNIT_SH}" stroke-width="10" stroke-linejoin="round" transform="translate(0 6)"/>
  <path d="M 210 456 L 256 566 L 302 456" fill="none" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>
  {"".join(f'<circle cx="268" cy="{y}" r="7" fill="{CREAM}" stroke="{INK}" stroke-width="4"/>' for y in (600, 660, 720))}
  <path d="M 140 520 Q 150 600 148 700" fill="none" stroke="{KNIT_SH}" stroke-width="5" stroke-linecap="round"/>
  <path d="M 372 520 Q 362 600 364 700" fill="none" stroke="{KNIT_SH}" stroke-width="5" stroke-linecap="round"/>
"""


def pendant() -> str:
    x, y = 256, 512
    return f"""
  <path d="M 232 462 Q 236 492 {x} {y - 12}" fill="none" stroke="{GOLD_SH}" stroke-width="3"/>
  <path d="M 280 462 Q 276 492 {x} {y - 12}" fill="none" stroke="{GOLD_SH}" stroke-width="3"/>
  <path d="M {x - 15} {y - 8} Q {x - 22} {y + 22} {x} {y + 24} Q {x + 22} {y + 22} {x + 15} {y - 8}" fill="none" stroke="{INK}" stroke-width="13" stroke-linecap="round"/>
  <path d="M {x - 15} {y - 8} Q {x - 22} {y + 22} {x} {y + 24} Q {x + 22} {y + 22} {x + 15} {y - 8}" fill="none" stroke="{GOLD}" stroke-width="6.5" stroke-linecap="round"/>
  <circle cx="{x - 15}" cy="{y + 8}" r="1.8" fill="{INK}"/><circle cx="{x + 15}" cy="{y + 8}" r="1.8" fill="{INK}"/>
  <circle cx="{x}" cy="{y + 20}" r="1.8" fill="{INK}"/>
"""


ARM_L = "M 150 506 Q 104 560 116 622 Q 132 660 214 644"
ARM_R = "M 362 506 Q 408 560 396 622 Q 380 660 298 644"


def arms() -> str:
    out = ""
    for d in (ARM_L, ARM_R):
        out += f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="58" stroke-linecap="round" stroke-linejoin="round"/>'
        out += f'<path d="{d}" fill="none" stroke="{KNIT}" stroke-width="46" stroke-linecap="round" stroke-linejoin="round"/>'
    # elbow creases and the cuffs
    out += f'<path d="M 112 600 Q 124 612 138 608" fill="none" stroke="{KNIT_SH}" stroke-width="5" stroke-linecap="round"/>'
    out += f'<path d="M 400 600 Q 388 612 374 608" fill="none" stroke="{KNIT_SH}" stroke-width="5" stroke-linecap="round"/>'
    return out


def cards() -> str:
    one = f"""
    <rect x="-32" y="-108" width="64" height="96" rx="8" fill="{CARD}" stroke="{INK}" stroke-width="5"/>
    <rect x="-24" y="-100" width="48" height="80" rx="4" fill="none" stroke="{CARD_LINE}" stroke-width="2.5"/>
    <path d="M 0 -76 L 10 -60 L 0 -44 L -10 -60 Z" fill="none" stroke="{CARD_LINE}" stroke-width="2.5"/>
"""
    return "".join(f'<g transform="translate(256 668) rotate({a})">{one}</g>' for a in (-17, 0, 17))


def hands() -> str:
    out = ""
    for x, s in ((222, -1), (290, 1)):
        out += f'<circle cx="{x}" cy="646" r="29" fill="{SKIN}" stroke="{INK}" stroke-width="{W}"/>'
        out += f'<ellipse cx="{x - s * 14}" cy="626" rx="11" ry="14" fill="{SKIN}" stroke="{INK}" stroke-width="5" transform="rotate({s * -30} {x - s * 14} 626)"/>'
        out += f'<path d="M {x + s * 6} 668 Q {x + s * 20} 664 {x + s * 24} 652" fill="none" stroke="{SKIN_SH}" stroke-width="5" stroke-linecap="round"/>'
    # cinta roja on the left wrist (the image's left)
    out += f'<path d="M 188 632 Q 186 650 192 666" fill="none" stroke="{INK}" stroke-width="12" stroke-linecap="round"/>'
    out += f'<path d="M 188 632 Q 186 650 192 666" fill="none" stroke="{RED}" stroke-width="6" stroke-linecap="round"/>'
    out += f'<path d="M 190 666 L 182 682 M 192 666 L 196 684" stroke="{RED}" stroke-width="4" stroke-linecap="round"/>'
    return out


def drawing(variant: str) -> str:
    return f"""
<defs>{head_defs()}</defs>
<g id="body">
  <path d="M 256 410 L 256 462" stroke="{INK}" stroke-width="8" stroke-linecap="round"/>
  {torso()}
  {pendant()}
  {arms()}
  {cards()}
  {hands()}
</g>
<g id="buns">
  {bun(146, 172)}
  {bun(366, 172)}
</g>
<g id="head">
  {face_skin()}
  {hair()}
  {ribbon(170, 190, -1)}
  {ribbon(342, 190, 1)}
  {clover(368, 250)}
</g>
<g id="face">{face(variant)}</g>
"""


VARIANTS = [
    "base",
    "sena_01",
    "sena_02",
    "sena_03",
    "sena_04",
    "sena_05",
    "sena_06",
    "sena_07",
    "sena_12",
]


def svg(variant: str, view: str = "50 98 412 412", size: tuple = (512, 512)) -> str:
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{size[0]}" height="{size[1]}" viewBox="{view}">'
        f"{drawing(variant)}</svg>\n"
    )


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[2]
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else root / "assets" / "avatars" / "cabulera"
    out.mkdir(parents=True, exist_ok=True)
    for v in VARIANTS:
        (out / f"{v}.svg").write_text(svg(v))
    (out / "portrait.svg").write_text(svg("base", "16 96 480 640", (480, 640)))
