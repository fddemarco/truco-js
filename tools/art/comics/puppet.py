"""The cast with a whole body: the head of the avatar, and clothes, arms and legs that take any pose.

A portrait always holds its cards, so whoever does something else in a comic is drawn here. A pose
is where the elbows, the hands, the knees and the feet are, in the units of the portrait and from
the chin (0, 0): down and to the right are positive.
"""

# ruff: noqa: E501

import math
import random
from dataclasses import dataclass

from cast import novata, novato
from cast import wardrobe as w
from cast.kit import Pupil, brush, curve, ellipse, mirror, round_eye
from victories.figure import BASES
from victories.kit import C, box, disc, flat, n, outlined, put, stroke

from comics.people import FACE_AREA, _own, cast, face

At = tuple[float, float]


@dataclass(frozen=True)
class Dress:
    """The colours of who has a body here."""

    ink: str
    skin: str
    top: str
    dark: str
    light: str
    legs: str
    shoes: str


DRESS = {
    "novato": Dress("#280e25", "#eafbfb", "#5fb68d", "#3f8a6d", "#8fd6b1", "#3d4c78", "#e2603c"),
    "novata": Dress("#280e25", "#fdf1ea", "#8d86d6", "#655cae", "#b3aeec", "#3d4c78", "#e2603c"),
    "roca": Dress("#07080a", "#fafbfc", "#6b4c3f", "#4b352d", "#8a6655", "#3b3a45", "#1f1d22"),
}


def limb(points: list[At], wide: float, colours: tuple[str, str, str], ink: str, edge: float = 7) -> str:  # fmt: skip
    """A sleeve or a leg along the points: a tube with its shade under it."""
    base, dark, light = colours
    d = curve([points[0], *points[1:-1], points[-1]], closed=False)
    lift = f'<g transform="translate({n(-wide * 0.1)} {n(-wide * 0.12)})">'
    return (
        stroke(d, wide + 2 * edge, ink)
        + stroke(d, wide, dark)
        + lift
        + stroke(d, wide * 0.74, base)
        + "</g>"
        + f'<g transform="translate({n(-wide * 0.22)} {n(-wide * 0.24)})">{stroke(d, wide * 0.1, light)}</g>'
    )


def hand(at: At, look: Dress, r: float = 27, point: At | None = None, thumb: At | None = None) -> str:  # fmt: skip
    """A round hand. `point` is where a finger ends and `thumb` where the thumb does."""
    fingers = "".join(
        stroke(f"M{at[0]} {at[1]}L{end[0]} {end[1]}", 24, look.ink)
        + stroke(f"M{at[0]} {at[1]}L{end[0]} {end[1]}", 11, look.skin)
        for end in (point, thumb)
        if end
    )
    ball = disc(at[0], at[1], r, look.skin, 7, look.ink)
    over = "".join(
        stroke(f"M{at[0]} {at[1]}L{end[0]} {end[1]}", 11, look.skin)
        for end in (point, thumb)
        if end
    )
    return fingers + ball + over


def _sleeve(shoulder: At, elbow: At, to: At, look: Dress, wide: float) -> str:
    cuff = (to[0] + (elbow[0] - to[0]) * 0.2, to[1] + (elbow[1] - to[1]) * 0.2)
    wrist = (to[0] + (elbow[0] - to[0]) * 0.32, to[1] + (elbow[1] - to[1]) * 0.32)
    return (
        limb([shoulder, elbow, wrist], wide, (look.top, look.dark, look.light), look.ink)
        + stroke(f"M{n(wrist[0])} {n(wrist[1])}L{n(cuff[0])} {n(cuff[1])}", wide * 0.86 + 13, look.ink)
        + stroke(f"M{n(wrist[0])} {n(wrist[1])}L{n(cuff[0])} {n(cuff[1])}", wide * 0.86, look.dark)
    )  # fmt: skip


def _legs(legs: tuple[tuple[At, At], tuple[At, At]], look: Dress, hip: float) -> str:
    out = []
    for side, (knee, foot) in zip((-1, 1), legs, strict=True):
        out.append(limb([(side * 44, hip - 16), knee, foot], 52, (look.legs, "#2b3557", "#5a6da3") if look.legs == "#3d4c78" else (look.legs, "#25242c", "#5a5868"), look.ink))  # fmt: skip
        x, y = foot
        out.append(outlined(curve([(x - 32, y - 8, C), (x + 30, y - 10, C), (x + 34 + side * 14, y + 26), (x + 30 + side * 16, y + 36, C), (x - 32 + side * 12, y + 36, C), (x - 36 + side * 8, y + 16)]), look.shoes, 7, look.ink))  # fmt: skip
        out.append(stroke(f"M{x - 30 + side * 10} {y + 34}H{x + 28 + side * 14}", 7, "#fff4e2" if look.shoes != "#1f1d22" else look.ink))  # fmt: skip
    return "".join(out)


# --- Heads --------------------------------------------------------------------------------------


def head(
    id: str, *, eyes: str = "rest", mouth: str = "rest", brows: float = 0, gaze: At | None = None
) -> str:
    """The head alone, its chin at 0, 0. `mouth` may also be "bite". `gaze` is where a hero looks."""
    base = id.split("_")[0]
    _, look, who = cast(id)
    if base == "roca":
        body = (BASES / "roca.svg").read_text()
        cut = "M-120 -40H640V236H-120Z" + w.oval(262.5, 226, 183, 183)
        markup = w.clothes("roca", cut, name="head")
    else:
        body = (novato if base == "novato" else novata).dressed("")
        markup = body[body.index(">") + 1 : body.rindex("</svg>")]
    area = FACE_AREA.search(body)
    assert area
    markup = markup.replace(area[0], "")
    down = eyes == "down"
    eyes = "shut" if down else eyes
    if mouth == "bite":
        under, over = face(id, eyes, "rest", brows)
        avatar = cast(id)[0]
        under = under.replace(avatar.rest["mouth"], avatar.senas["05"]["mouth"])
        under = under.replace(avatar.rest.get("chin", "\0"), "")
    else:
        under, over = face(id, eyes, mouth, brows)
    if down:  # the lids of who looks at their hands: a shut eye the other way up
        shut = cast(id)[0].senas["02"]["eye-left"]
        under = under.replace(shut, f'<g transform="matrix(1 0 0 -1 0 478)">{shut}</g>')
    if gaze and base != "roca":
        rest = cast(id)[0].rest
        wide = eyes == "wide"
        rx, ry, p, q = (42, 43, 14, 16) if wide else (38, 37, 16, 18)
        for side, x in (("left", 189), ("right", 319)):
            new = round_eye(look, side, x, 244, rx, ry, Pupil(gaze[0], gaze[1], p, q), lid=0 if wide else 0.18)  # fmt: skip
            old = cast(id)[0].senas["01"][f"eye-{side}"] if wide else rest[f"eye-{side}"]
            under, over = under.replace(old, new), over.replace(old, new)
    return (
        f'<g transform="translate({-who.chin[0]} {-who.chin[1]})">'
        f'<clipPath id="face-area"><path d="{area[1]}"/></clipPath>{markup}'
        f'<g clip-path="url(#face-area)">{under}</g>{over}</g>'
    )


def back_of_head(id: str) -> str:
    """A hero from behind: the woollen hat, and Novata's pigtails."""
    girl = id.startswith("novata")
    look = novata.LOOK if girl else novato.LOOK
    colour, dark = (novata.HAIR, novata.HAIR_DARK) if girl else (look.skin, look.shade)
    wool = novata.WOOL if girl else ("#a0dbf0", "#75afcd", "#c3f2fa")
    ball = w.head(256, 254, 133.5, 134, colour, dark, look.ink, 8)
    strands = "".join(
        f'<path fill="{look.ink}" d="{brush([(256 + d * 0.5, 190), (256 + d, 290), (256 + d * 0.9, 372)], [0.6, 3.4, 0.6])}"/>'
        for d in (-90, -48, 0, 48, 90)
    ) if girl else ""  # fmt: skip
    # The hat comes lower at the back: over where the face would be.
    hat = f'<g transform="translate(0 26)">{w.woollen_hat(wool)}</g>'
    fill = w.piece("hat-low", [(124, 214, C), (388, 214, C), (388, 250), (256, 262), (124, 250)], colour, look.ink, 0)  # fmt: skip
    return (
        '<g transform="translate(-256 -388)">'
        + (novata.pigtails() if girl else "")
        + ball
        + strands
        + (fill if girl else "")
        + hat
        + (novata.ties() if girl else "")
        + "</g>"
    )


# --- Bodies -------------------------------------------------------------------------------------


def medal(x: float, y: float, size: float = 1) -> str:
    """The medal of the hero's old town: a bottle cap on a ribbon, with a 1."""
    ring = []
    for i in range(24):
        a = 2 * math.pi * i / 24
        r = 27 if i % 2 else 31
        ring.append((r * math.cos(a), r * math.sin(a), 1))
    return put(
        x, y,
        outlined("M-15 -46H15L10 -8H-10Z", "#e2603c", 5, "#280e25"),
        flat("M-4 -44H4L3 -10H-3Z", "#fff4e2"),
        outlined(curve(ring), "#f6bf3b", 5.5, "#280e25"),
        disc(0, 0, 19, "#ffe59a", 0),
        stroke("M-6 -6L2 -12V12", 6, "#8a4f1c"),
        size=size,
    )  # fmt: skip


@dataclass(frozen=True)
class Pose:
    """Where the arms and the legs go. An arm is its elbow and its hand; a leg, its knee and foot.
    `over` says which arms pass over the face."""

    left: tuple[At, At] = ((-128, 150), (-60, 196))
    right: tuple[At, At] = ((128, 150), (60, 196))
    legs: tuple[tuple[At, At], tuple[At, At]] | None = None
    point: tuple[At | None, At | None] = (None, None)
    over: tuple[bool, bool] = (True, True)
    held: str = ""  # in the hands: over the body and under them
    hands: bool = True


def _hero_body(look: Dress, *, wears_medal: bool, behind: bool = False) -> tuple[str, str]:
    """What is behind the head, and the clothes under it."""
    torso = [(-56, 30, C), (-92, 52), (-108, 110), (-112, 176), (-100, 236, C), (100, 236, C), (112, 176), (108, 110), (92, 52), (56, 30, C)]  # fmt: skip
    shade = [(30, 20), (62, 90), (66, 170), (52, 250), (130, 250), (130, 20)]
    hood = [(-84, 40), (-78, 4), (-30, -8), (30, -8), (78, 4), (84, 40), (40, 62), (0, 68), (-40, 62)]  # fmt: skip
    name = "torso"
    if behind:
        drape = [(-84, 22), (-50, 2), (50, 2), (84, 22), (66, 84), (0, 128), (-66, 84)]
        return "", w.piece(name, torso, look.top, look.ink, 7.5, w.flat(shade, look.dark)) + w.piece(
            "hood", drape, look.top, look.ink, 7,
            w.flat([(-60, 60), (0, 112), (66, 60), (70, 140), (-70, 140)], look.dark),
        )  # fmt: skip
    pocket = stroke("M-62 236C-60 200 -46 182 -40 178H40C46 182 60 200 62 236", 5.5, look.ink)
    cords = "".join(
        stroke(f"M{s * 24} 58C{s * 26} 84 {s * 22} 100 {s * 25} 122", 10, look.ink)
        + stroke(f"M{s * 24} 58C{s * 26} 84 {s * 22} 100 {s * 25} 122", 4, "#fff4e2")
        for s in (-1, 1)
    )
    body = (
        w.piece(name, torso, look.top, look.ink, 7.5, w.flat(shade, look.dark), pocket)
        + w.piece(
            "collar", [(-78, 16, C), (-86, 44), (-46, 70), (0, 84, C), (46, 70), (86, 44), (78, 16, C), (40, 46), (0, 56), (-40, 46)], look.top, look.ink, 6.5,
            w.flat([(0, 40), (60, 30), (100, 20), (80, 100), (0, 100)], look.dark),
        )
        + cords
        + (medal(-58, 122, 0.98) if wears_medal else "")
    )  # fmt: skip
    return w.piece("hood", hood, look.dark, look.ink, 7), body


def _roca_body(look: Dress) -> tuple[str, str]:
    torso = [(-60, 34, C), (-104, 56), (-124, 116), (-126, 190), (-112, 262, C), (112, 262, C), (126, 190), (124, 116), (104, 56), (60, 34, C)]  # fmt: skip
    shirt = [(-54, 30, C), (54, 30, C), (40, 110), (0, 196, C), (-40, 110)]
    ribs = "".join(stroke(f"M{s * (74 - i * 9)} {64 + i * 24}L{s * (56 - i * 9)} {58 + i * 24}", 3.4, look.dark) for s in (-1, 1) for i in range(5))  # fmt: skip
    body = (
        w.piece(
            "torso", torso, look.top, look.ink, 8,
            w.flat([(50, 20), (84, 100), (86, 180), (70, 280), (150, 280), (150, 20)], look.dark),
            w.piece("shirt", shirt, "#e0dad6", look.ink, 7, w.flat([(10, 20), (20, 100), (-6, 210), (70, 100), (70, 20)], "#b5adad")),
            ribs,
            stroke("M-88 44C-78 110 -46 170 -18 214V270M88 44C78 110 46 170 18 214V270", 5, look.ink),
            *(disc(0, y, 5.4, "#e0dad6", 2.8, look.ink) for y in (76, 112, 146)),
            *(disc(4, y, 8, "#3a2820", 4, look.ink) for y in (222, 250)),
        )
        + outlined("M-6 34L-56 22L-62 62L-34 84Z", "#e0dad6", 6, look.ink)
        + outlined("M6 34L56 22L62 62L34 84Z", "#cfc7c4", 6, look.ink)
    )  # fmt: skip
    neck = stroke("M0 -8V40", 26, look.ink)
    return neck, body


def figure(
    id: str, x: float, y: float, size: float, pose: Pose | None = None, *,
    eyes: str = "rest", mouth: str = "rest", brows: float = 0, gaze: At | None = None,
    nod: float = 0, lean: float = 0, flip: bool = False, wears_medal: bool = True, behind: bool = False,
) -> str:  # fmt: skip
    """Somebody with their chin at x, y. `nod` turns the head, and `lean` everything."""
    pose = pose or Pose()
    base = id.split("_")[0]
    look = DRESS[base]
    roca = base == "roca"
    wide = 58 if roca else 54
    at_shoulder = 92 if roca else 80
    back, body = (
        _roca_body(look) if roca else _hero_body(look, wears_medal=wears_medal, behind=behind)
    )
    arms, hands = [], []
    for side, (elbow, to), finger in zip((-1, 1), (pose.left, pose.right), pose.point, strict=True):
        arms.append(_sleeve((side * at_shoulder, 74), elbow, to, look, wide))
        hands.append(hand(to, look, 30 if roca else 27, finger) if pose.hands else "")
    top = back_of_head(id) if behind else head(id, eyes=eyes, mouth=mouth, brows=brows, gaze=gaze)
    top = f'<g transform="rotate({n(nod)} 0 20)">{top}</g>' if nod else top
    legs = _legs(pose.legs, look, 262 if roca else 236) if pose.legs else ""
    under = "".join(a for a, over in zip(arms, pose.over, strict=True) if not over)
    over = "".join(a for a, o in zip(arms, pose.over, strict=True) if o)
    drawing = legs + under + back + body + top + over + pose.held + "".join(hands)
    if behind:
        drawing = legs + under + over + "".join(hands) + pose.held + body + top
    spin = f" rotate({n(lean)})" if lean else ""
    return f'<g transform="translate({n(x)} {n(y)}){spin} scale({-1 if flip else 1} 1) scale({size})">{_own(drawing)}</g>'


# --- The club's regulars ------------------------------------------------------------------------

SKINS = ("#f6d9c0", "#e9b892", "#c98a62", "#f3e3d6", "#b97a54")
SHIRTS = ("#3c8c74", "#d8784a", "#5d6fae", "#c9a13b", "#a94f5e", "#6d8f4a", "#7b5a94")
HAIRS = ("#4a2c1e", "#2b2024", "#a9a3a0", "#8c4f28", "#d9b15a")


def regular(
    seed: int, x: float, y: float, size: float, *, face_: str = "calm", turn: float = 0, flip: bool = False,
) -> str:  # fmt: skip
    """One of the club's regulars, chin at x, y. `face_`: calm, laugh, gape, or back (from behind)."""
    r = random.Random(seed)  # noqa: S311 (a drawing, always the same)
    ink = "#2a1512"
    skin, shirt, hair = r.choice(SKINS), SHIRTS[seed % len(SHIRTS)], r.choice(HAIRS)
    kind = seed % 5
    body = outlined(curve([(-60, 20, C), (-116, 54), (-136, 150), (-134, 560, C), (134, 560, C), (136, 150), (116, 54), (60, 20, C)]), shirt, 8, ink)  # fmt: skip
    body += outlined("M-46 14L0 62L46 14Z", "#fff4e2", 6, ink)
    ball = disc(0, -112, 116, skin, 8, ink)
    locks = {
        0: outlined(curve([(-118, -110), (-124, -190), (-60, -240), (40, -240), (118, -190), (118, -110), (92, -168), (20, -186), (-70, -170)]), hair, 7, ink),
        1: outlined(curve([(-150, -160), (-100, -238), (10, -256), (120, -226), (140, -172), (60, -176), (-40, -170)]), "#46527a", 7, ink),
        2: outlined(curve([(-122, -40), (-130, -170), (-50, -244), (50, -244), (130, -170), (122, -40), (98, -110), (40, -186), (-60, -176), (-98, -110)]), hair, 7, ink) + disc(0, -256, 36, hair, 7, ink),
        3: "".join(outlined(curve([(s * 124, -80), (s * 134, -130), (s * 112, -170), (s * 98, -120)]), hair, 6, ink) for s in (-1, 1)),
        4: outlined(curve([(-116, -150, C), (-104, -214), (-40, -250), (40, -250), (104, -214), (116, -150, C)]), "#c9553c", 7, ink) + outlined("M-60 -156H150Q170 -136 140 -136H-60Z", "#a43f2c", 7, ink),
    }[kind]  # fmt: skip
    if face_ == "back":
        look = outlined(curve([(-112, -90), (-116, -180), (-50, -232), (50, -232), (116, -180), (112, -90), (60, -26), (-60, -26)]), hair, 7, ink)  # fmt: skip
        top = ball + look + (locks if kind in (1, 4) else "")
        return put(x, y, body, top, turn=turn, size=f"{-size if flip else size} {size}")
    eyes = {
        "calm": "".join(ellipse(s * 42, -108, 9, 12, ink) for s in (-1, 1)),
        "laugh": stroke("M-62 -104Q-42 -126 -22 -104M22 -104Q42 -126 62 -104", 7, ink),
        "gape": "".join(disc(s * 44, -112, 25, "#fff", 5.5, ink) + disc(s * 44 + 3, -110, 8, ink) for s in (-1, 1)),
    }[face_]  # fmt: skip
    mouth = {
        "calm": stroke("M-26 -58Q0 -46 26 -58", 6, ink),
        "laugh": outlined("M-42 -70Q0 -62 42 -70Q34 -18 0 -18Q-34 -18 -42 -70Z", "#7c2430", 6, ink),
        "gape": f'<ellipse cx="0" cy="-48" rx="17" ry="22" fill="#7c2430" stroke="{ink}" stroke-width="6"/>',
    }[face_]  # fmt: skip
    whiskers = ""
    if kind in (1, 3):
        whiskers = outlined(curve(m := [(0, -82, C), (-30, -88), (-58, -66), (-30, -64), (0, -70, C)]), hair, 5, ink) + outlined(curve(mirror(m, 0)), hair, 5, ink)  # fmt: skip
    glasses = ""
    if kind == 2:
        glasses = "".join(f'<circle cx="{s * 44}" cy="-110" r="32" fill="none" stroke="{ink}" stroke-width="6"/>' for s in (-1, 1)) + stroke("M-12 -112H12", 6, ink)  # fmt: skip
    return put(x, y, body, ball, eyes, mouth, whiskers, locks, glasses, turn=turn, size=f"{-size if flip else size} {size}")  # fmt: skip


# --- What they hold -----------------------------------------------------------------------------


def back(x: float, y: float, wide: float, turn: float = 0) -> str:
    """The back of a card."""
    h = wide * 1.5
    return put(
        x, y,
        box(-wide / 2, -h / 2, wide, h, "#f0b9ae", wide * 0.07, wide * 0.1, "#17100f"),
        box(-wide * 0.38, -h * 0.42, wide * 0.76, h * 0.84, "#8c1f28", 0, wide * 0.05),
        stroke(f"M0 {n(-h * 0.26)}L{n(wide * 0.2)} 0L0 {n(h * 0.26)}L{n(-wide * 0.2)} 0Z", wide * 0.045, "#d8606a"),
        turn=turn,
    )  # fmt: skip


def fan(x: float, y: float, wide: float, turn: float = 0) -> str:
    """Three cards in a hand, from behind."""
    return put(x, y, back(-wide * 0.62, 6, wide, -16), back(0, 0, wide, -2), back(wide * 0.62, 6, wide, 14), turn=turn)  # fmt: skip


def mate(x: float, y: float, size: float = 1, turn: float = 0) -> str:
    ink = "#17100f"
    return put(
        x, y,
        stroke("M6 -46L26 -104L50 -122", 13, ink), stroke("M6 -46L26 -104L50 -122", 5, "#c9ccd4"),
        outlined(curve([(-34, -46, C), (-46, -10), (-36, 32), (0, 46), (36, 32), (46, -10), (34, -46, C)]), "#7a4a30", 7, ink),
        flat(curve([(10, -40), (24, 0), (6, 38), (36, 24), (40, -10), (32, -40)]), "#573122"),
        f'<ellipse cx="0" cy="-46" rx="37" ry="12" fill="#c9ccd4" stroke="{ink}" stroke-width="6"/>',
        ellipse(0, -47, 26, 7, "#7d8f3a"),
        turn=turn, size=size,
    )  # fmt: skip


def thermos(x: float, y: float, size: float = 1, turn: float = 0) -> str:
    ink = "#17100f"
    return put(
        x, y,
        box(-34, -130, 68, 170, "#3c8c74", 7, 12, ink), box(-20, -122, 12, 150, "#7fc3a0", 0, 6),
        box(-34, -10, 68, 14, "#c9ccd4", 5, 0, ink),
        box(-24, -168, 48, 40, "#c9ccd4", 7, 8, ink),
        turn=turn, size=size,
    )  # fmt: skip


def beans(count: int, x: float, y: float, wide: float, high: float, size: float = 1, seed: int = 4) -> str:  # fmt: skip
    """A pile of beans, for the score, its base at y: every one of them is there to be counted."""
    r = random.Random(seed)  # noqa: S311
    left, rows, row = count, [], 1
    while left > 0:
        rows.append(min(row, left))
        left -= row
        row += 1
    rows.sort(reverse=True)
    out = []
    for i, many in enumerate(rows):
        for j in range(many):
            bx = x + (j - (many - 1) / 2) * wide / max(rows[0], 1) + r.uniform(-3, 3)
            by = y - i * high / max(len(rows), 1) + r.uniform(-2, 2)
            tone = r.choice(("#f6e7cf", "#f0d9b8", "#fbf1df"))
            out.append(put(bx, by, outlined("M-13 2C-15 -10 -4 -12 0 -7C4 -12 15 -10 13 2C11 12 -11 12 -13 2Z", tone, 4.4, "#4a2c1e"), turn=r.uniform(-30, 30), size=size))  # fmt: skip
    return "".join(out)


__all__ = [
    "Pose", "back", "back_of_head", "beans", "fan", "figure", "hand", "head", "limb", "mate", "medal", "regular", "thermos",
]  # fmt: skip
