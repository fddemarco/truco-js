"""How the story starts: someone new in town loses 29 to 0 against Roca, bluffs him with a four, and
he laughs for the first time in years. The script is `docs/story-mode.md`'s."""

# ruff: noqa: E501

import math
import random

from comics.kit import (
    INK,
    C,
    Panel,
    boom,
    box,
    card,
    curve,
    dim,
    disc,
    dots,
    ellipse,
    flat,
    glow,
    grade,
    n,
    outlined,
    poly,
    put,
    rain,
    rays,
    rect,
    shine,
    shout,
    speed,
    stroke,
)  # fmt: skip
from comics.puppet import (
    Pose,
    back,
    beans,
    fan,
    figure,
    head,
    limb,
    mate,
    regular,
    thermos,
)  # fmt: skip

STANDING = (((-48, 300), (-50, 366)), ((48, 300), (50, 366)))


def other(hero: str) -> str:
    """The one the player didn't choose: Roca's other pupil, later."""
    return "novata" if hero == "novato" else "novato"


def clear(markup: str, opacity: float) -> str:
    return f'<g opacity="{opacity}">{markup}</g>'


# --- The street ---------------------------------------------------------------------------------


def sign(x: float, y: float, size: float) -> str:
    """The club's, lit."""
    shapes = {
        "C": "M34 10C24 -4 2 2 2 26C2 50 24 56 34 42", "L": "M4 0V52H32", "U": "M4 0V34C4 58 34 58 34 34V0",
        "B": "M4 0V52H20C40 52 40 26 18 25C36 24 34 0 18 0H4M4 25H18",
    }  # fmt: skip
    return put(
        x, y,
        box(-124, -44, 248, 88, "#8c2f2a", 8, 14, INK), box(-112, -32, 224, 64, "#b5402f", 0, 9),
        *(f'<g transform="translate({-94 + i * 50} -26)">{stroke(shapes[c], 11, "#ffe9a8")}</g>' for i, c in enumerate("CLUB")),
        size=size,
    )  # fmt: skip


def club(x: float, y: float, size: float) -> str:
    """The club from the street, the middle of its doorstep at x, y."""
    return put(
        x, y,
        outlined("M-250 0V-330H250V0Z", "#c4694a", 8, INK),
        flat("M150 -326H246V-4H150Z", "#9c4c39"),
        outlined("M-272 -352H272V-314H-272Z", "#e8b26d", 8, INK),
        *(box(a, -232, 124, 142, "#ffd873", 8, 4, INK) for a in (-214, 90)),
        *(flat(curve([(a + 20, -92, C), (a + 26, -120), (a + 14, -150), (a + 40, -176), (a + 66, -150), (a + 56, -120), (a + 74, -92, C)]), "#b06a2c") for a in (-206, 110)),
        *(stroke(f"M{a + 62} -232V-90M{a} -164H{a + 124}", 6, INK) for a in (-214, 90)),
        box(-62, -226, 124, 226, "#ffe59a", 8, 4, INK),
        outlined("M-62 -226L-20 -206V10L-62 0Z", "#3f6d58", 7, INK),
        disc(-30, -104, 5, "#ffe59a", 3, INK),
        size=size,
    ) + sign(x, y - 290 * size, size * 0.98)  # fmt: skip


def bus(x: float, y: float, size: float) -> str:
    """A colectivo that leaves, its wheels on y."""
    body = "M0 -40V-250Q0 -300 50 -300H620V-40Z"
    return put(
        x, y,
        outlined(body, "#d8433a", 9, INK),
        flat("M6 -150H620V-108H6Z", "#fff4e2"), flat("M6 -104H620V-92H6Z", "#f2b233"),
        flat("M50 -294H620V-276H36Z", "#ef7a63"),
        *(box(a, -258, 100, 90, "#ffe59a", 7, 10, INK) for a in (130, 246, 362, 478)),
        *(flat(f"M{a + 14} -174L{a + 60} -252H{a + 82}L{a + 36} -174Z", "#fff6cf") for a in (130, 246, 362, 478)),
        box(26, -258, 84, 90, "#ffe59a", 7, 10, INK),
        box(-6, -138, 20, 46, "#ffb03b", 6, 6, INK),
        stroke("M10 -66H600", 5, "#8c1f28"),
        *(disc(a, -40, 46, "#2a2430", 8, INK) + disc(a, -40, 20, "#8f93a5", 5, INK) for a in (150, 500)),
        size=size,
    )  # fmt: skip


def houses(y: float, w: float, seed: int, colours: tuple[str, str], lit: str = "#e9ad52") -> str:
    """A row of roofs far away, with somebody still up in a few."""
    draw = random.Random(seed)  # noqa: S311
    x, out = -20.0, []
    while x < w + 20:
        wide, high = draw.uniform(90, 160), draw.uniform(120, 270)
        out.append(rect(x, y - high, wide + 2, high + 4, draw.choice(colours)))
        if draw.random() < 0.4:
            out.append(rect(x + wide * 0.2, y - high - 34, 40, 36, colours[0]))
        for wx in range(int(x + 18), int(x + wide - 26), 44):
            for wy in range(int(y - high + 22), int(y - 40), 56):
                out.append(rect(wx, wy, 20, 26, lit if draw.random() < 0.2 else "#16204a"))
        x += wide
    return "".join(out)


def arrives(hero: str) -> str:
    """The bus leaves, and there you are: a suitcase, a box and the rain."""
    wet = "".join(
        clear(rect(x, y, wide, 7, colour), 0.6)
        for x, y, wide, colour in [(486, 640, 180, "#ffd873"), (560, 662, 230, "#f2a45a"), (440, 690, 120, "#ffd873"), (640, 700, 170, "#e2603c"), (100, 706, 230, "#ffe9a8"), (150, 728, 150, "#ffe9a8")]
    )  # fmt: skip
    parcel = (
        box(-88, 138, 176, 124, "#d29a5b", 7, 6, "#280e25")
        + flat("M-84 142H84V160H-84Z", "#e7b87a")
        + flat("M-18 142H18V258H-18Z", "#f0d2a0")
        + stroke("M-88 138L-104 120M88 138L104 120", 7, "#280e25")
    )
    case = put(
        392, 640,
        outlined("M-34 -118V-150H34V-118", "none", 12, INK), box(-74, -120, 148, 126, "#7a4a30", 8, 14, INK),
        box(-60, -106, 120, 24, "#94613f", 0, 8), *(box(a, -120, 16, 126, "#f0c46a", 5, 0, INK) for a in (-50, 34)),
    )  # fmt: skip
    return "".join(
        [
            rect(-10, -10, 880, 780, "#22336b"), dots("sky", 0, 0, 860, 420, "#2c4182", 20, (6.6, 0.6)),
            houses(520, 860, 7, ("#1a2757", "#1e2d62")),
            rect(-10, 516, 880, 260, "#34416f"), rect(-10, 600, 880, 170, "#2a3560"),
            stroke("M-10 516H870", 7, INK), stroke("M-10 600H870", 6, INK),
            wet,
            bus(430, 612, 0.98),
            *(outlined(curve([(a, 610), (a - 26, 596), (a - 54, 612), (a - 24, 622)]), "#7f93c8", 0, INK) for a in (470, 440)),
            stroke("M396 520Q374 506 352 520M404 470Q372 452 344 468M400 560Q380 552 362 562", 7, "#9fb2e0"),
            grade("#8fa3e6", 0.75),
            # The street lamp, and who is under it.
            flat("M196 60H264L440 690Q224 760 8 690Z", "#ffe9a8").replace("<path", '<path opacity="0.26"'),
            *(clear(box(430 + a * 0.98, 359, 98, 88, "#ffd873", 0, 9), 0.8) for a in (130, 246, 362)),
            stroke("M60 700V96Q60 40 120 40H214", 17, INK), stroke("M60 700V96Q60 40 120 40H214", 6, "#5d6fae"),
            outlined("M180 34H282L262 66H198Z", "#46527a", 7, INK), ellipse(230, 68, 36, 10, "#fffbe6"),
            case,
            figure(hero, 226, 440, 0.7, Pose(left=((-132, 130), (-94, 200)), right=((132, 130), (94, 200)), legs=STANDING, held=parcel), gaze=(10, -4), brows=10, wears_medal=False),
            rain(860, 760, 110, 5),
            dim("a", 330, 420, 720, "#0c1230", 0.7),
        ]
    )  # fmt: skip


def moves_in(hero: str) -> str:
    """A bare room. The medal is the first thing out of the box."""
    planks = "".join(stroke(f"M{x} 566L{(x - 280) * 1.6 + 280} 800", 4, "#3d2c4c") for x in range(-160, 760, 80))  # fmt: skip
    pane = (
        box(334, 90, 178, 226, "#22336b", 10, 4, INK) + f'<svg x="334" y="90" width="178" height="226">{houses(230, 178, 3, ("#1a2757", "#1e2d62"))}{shine("far", 60, 210, 90, "#ffb650", 0.9)}{rain(178, 226, 26, 8)}</svg>'
        + stroke("M423 90V316M334 200H512", 9, INK) + box(322, 312, 202, 18, "#8f6a4c", 7, 3, INK)
    )  # fmt: skip
    crate = put(
        404, 712,
        outlined("M-104 -112L-140 -152M104 -112L146 -146", "none", 9, INK),
        outlined("M-104 -112L-146 -150L-10 -146L0 -112ZM104 -112L150 -148L20 -146L0 -112Z", "#e7b87a", 7, INK),
        box(-104, -112, 208, 132, "#d29a5b", 8, 5, INK), flat("M-98 -106H98V-88H-98Z", "#a97440"),
        box(-20, -112, 40, 132, "#f0d2a0"), box(-104, -112, 208, 132, "none", 8, 5, INK),
        back(-56, -132, 48, -22), back(-30, -140, 48, -6), back(-2, -138, 48, 10),
    )  # fmt: skip
    return "".join(
        [
            rect(-10, -10, 600, 820, "#7d6aa3"), dots("wall", 0, 0, 560, 560, "#6d5a93", 20, (0.6, 6)),
            clear(rect(60, 150, 130, 170, "#8d7ab3"), 0.9),
            rect(-10, 560, 600, 260, "#584069"), planks, outlined("M-20 548H600V570H-20Z", "#a48ac2", 6, INK),
            pane,
            grade("#c9b6ea", 0.8),
            shine("bulb", 66, 176, 430, "#ffcf6e", 0.75),
            stroke("M66 -20V110", 6, INK), box(52, 104, 28, 26, "#46527a", 6, 4, INK), disc(66, 156, 28, "#fff6cf", 6, INK),
            # Sitting on the suitcase.
            box(92, 604, 220, 116, "#7a4a30", 8, 14, INK), box(106, 616, 192, 20, "#94613f", 0, 8), *(box(a, 604, 18, 116, "#f0c46a", 5, 0, INK) for a in (124, 262)),
            figure(hero, 202, 444, 0.78, Pose(left=((-150, 100), (-104, 158)), right=((120, 186), (-24, 166)), legs=(((-66, 262), (-78, 330)), ((66, 262), (78, 330)))), eyes="wide", gaze=(-7, 14), mouth="grin", brows=8),
            crate,
            *(put(a, b, stroke("M0 -15V15M-15 0H15", 6, "#fff6cf"), size=s) for a, b, s in [(96, 516, 1), (124, 484, 0.6), (240, 470, 0.7)]),
            dim("b", 230, 440, 620, "#1d1030", 0.7),
        ]
    )  # fmt: skip


def sees_the_club(hero: str) -> str:
    """The only light in the street."""
    del hero
    return "".join(
        [
            rect(-10, -10, 320, 820, "#1f2e63"), dots("n", 0, 0, 288, 420, "#2a3d7c", 18, (6, 0.6)),
            disc(214, 92, 34, "#fdf3cf"), disc(228, 84, 30, "#1f2e63"),
            houses(470, 288, 12, ("#16214b", "#1a2757"), "#1a2757"),
            rect(-10, 466, 320, 360, "#2b3868"),
            flat(poly([(100, 560), (200, 560), (300, 800), (-10, 800)]), "#ffd873").replace("<path", '<path opacity="0.42"'),
            club(146, 566, 0.46),
            shine("c", 146, 500, 230, "#ffae45", 0.85),
            *(clear(rect(a, b, c, 6, "#ffd873"), 0.75) for a, b, c in [(96, 612, 90), (120, 640, 120), (70, 672, 80), (110, 700, 130)]),
            rain(288, 788, 60, 4),
            # The frame of your window.
            stroke("M144 -10V800M-10 330H300", 15, INK), stroke("M144 -10V800M-10 330H300", 5, "#7d6aa3"),
            box(-4, -4, 296, 800, "none", 40, 0, INK), box(8, 8, 272, 772, "none", 12, 0, "#7d6aa3"),
        ]
    )  # fmt: skip


# --- The club, inside ---------------------------------------------------------------------------

WOOD = ("#9a5a30", "#74401f", "#c07c46")


def wall(w: float, floor: float, name: str) -> str:
    """Green below and cream above, as every club of a barrio."""
    pennants = "".join(outlined(f"M{x} {y}L{x + 74} {y + 17}L{x} {y + 34}Z", c, 5, INK) for x, y, c in [(60, floor * 0.2, "#e2603c"), (w * 0.72, floor * 0.14, "#5d6fae"), (w * 0.44, floor * 0.1, "#3c8c74")])  # fmt: skip
    return "".join(
        [
            rect(-10, -10, w + 20, floor + 20, "#f0c98a"), dots(name, 0, 0, w, floor * 0.6, "#e6b770", 18, (6.4, 0.6)),
            rect(-10, floor * 0.6, w + 20, floor * 0.4 + 6, "#4d8a6d"),
            *(stroke(f"M{x} {n(floor * 0.62)}V{n(floor)}", 4, "#3a6e56") for x in range(24, int(w), 62)),
            outlined(f"M-20 {n(floor * 0.58)}H{w + 20}V{n(floor * 0.62)}H-20Z", "#8f5433", 6, INK),
            pennants,
        ]
    )  # fmt: skip


def boards(w: float, y: float, h: float) -> str:
    lines = "".join(stroke(f"M{x} {y}L{n((x - w / 2) * 2 + w / 2)} {h + 20}", 4, "#6f3a22") for x in range(-120, int(w) + 140, 86))  # fmt: skip
    return (
        rect(-10, y, w + 20, h - y + 20, "#94532f") + lines + stroke(f"M-10 {y}H{w + 10}", 7, INK)
    )


def tabletop(x: float, y: float, wide: float, deep: float, legs: float = 0) -> str:
    """A table with a green cloth, the middle of its far edge at x, y."""
    wood, dark, light = WOOD
    far, near = wide * 0.42, wide * 0.5
    out = ""
    if legs:
        out += "".join(outlined(f"M{n(x + s * near * 0.8 - 11)} {y + deep}V{y + deep + legs}H{n(x + s * near * 0.8 + 11)}V{y + deep}Z", dark, 6, INK) for s in (-1, 1))  # fmt: skip
    top = poly([(x - far, y), (x + far, y), (x + near, y + deep), (x - near, y + deep)])
    cloth = poly([(x - far * 0.9, y + deep * 0.1), (x + far * 0.9, y + deep * 0.1), (x + near * 0.9, y + deep * 0.86), (x - near * 0.9, y + deep * 0.86)])  # fmt: skip
    edge = outlined(f"M{n(x - near)} {n(y + deep)}H{n(x + near)}V{n(y + deep + 22)}H{n(x - near)}Z", dark, 7, INK)  # fmt: skip
    return out + edge + outlined(top, wood, 8, INK) + flat(poly([(x - far, y + 4), (x + far, y + 4), (x + far, y + 9), (x - far, y + 9)]), light) + flat(cloth, "#3a8a5f")  # fmt: skip


def hanging(x: float, y: float, size: float, reach: float = 520) -> str:
    """A tin lamp and its light."""
    return put(
        x, y,
        flat(poly([(-56, 8), (56, 8), (reach * 0.52, reach), (-reach * 0.52, reach)]), "#fff0b8").replace("<path", '<path opacity="0.3"'),
        stroke("M0 -900V-56", 6, INK), ellipse(0, 10, 56, 13, "#fffbe6"),
        outlined("M-22 -60H22L84 10Q0 -8 -84 10Z", "#c8433a", 7, INK), stroke("M-32 -30Q-50 -14 -58 -6", 5, "#f0907c"),
        size=size,
    )  # fmt: skip


def chair(x: float, y: float, size: float) -> str:
    """An empty chair, seen from its back, its feet at y."""
    dark = WOOD[1]
    return put(
        x, y,
        *(outlined(f"M{a} -230H{a + 20}V0H{a}Z", dark, 6, INK) for a in (-66, 46)),
        outlined("M-76 -232H76V-196H-76Z", WOOD[2], 7, INK), outlined("M-60 -170H60V-146H-60Z", WOOD[0], 6, INK),
        outlined("M-78 -112H78L86 -84H-86Z", WOOD[0], 7, INK),
        size=size,
    )  # fmt: skip


def group(x: float, y: float, size: float, seeds: tuple[int, int, int], faces: tuple[str, str]) -> str:  # fmt: skip
    """Two that play, and one that looks on."""
    return put(
        x, y,
        regular(seeds[2], 0, -80, 0.8, face_="laugh"),
        regular(seeds[0], -190, 0, 0.9, face_=faces[0], turn=-3), regular(seeds[1], 190, 0, 0.9, face_=faces[1], turn=3, flip=True),
        tabletop(0, 130, 540, 100, 170),
        fan(-120, 120, 46, -8), fan(120, 118, 46, 8), beans(9, 0, 196, 90, 40), mate(-190, 172, 0.7),
        size=size,
    )  # fmt: skip


def inside(hero: str) -> str:
    """Every table is full but one."""
    del hero
    return "".join(
        [
            wall(860, 440, "w1"), boards(860, 440, 800),
            # Behind the bar.
            box(250, 250, 134, 12, "#8f5433", 5, 0, INK), *(box(258 + i * 30, 250 - h, 20, h, c, 5, 6, INK) for i, (h, c) in enumerate([(62, "#3c8c74"), (76, "#7b5a94"), (54, "#e2603c"), ])),
            group(170, 400, 0.46, (2, 4, 6), ("laugh", "calm")),
            group(716, 392, 0.42, (11, 3, 5), ("calm", "laugh")),
            hanging(170, 130, 0.8, 480), hanging(716, 120, 0.76, 480),
            grade("#f2a96a", 0.55),
            # Him, in a pool of light of his own.
            hanging(452, 168, 0.92, 520), ellipse(452, 700, 236, 54, "#ffe9a8", 'opacity="0.4"'),
            figure("roca", 452, 462, 0.44, Pose(left=((-170, 170), (-90, 230)), right=((170, 170), (70, 236)), held=mate(-92, 206, 0.95)), nod=-2),
            tabletop(452, 562, 290, 58, 90), back(430, 584, 26, 82), thermos(540, 590, 0.42),
            chair(452, 768, 0.72),
            # Those nearest are only their backs.
            clear(regular(11, 66, 716, 0.84, face_="back", turn=6), 1), regular(14, 806, 722, 0.84, face_="back", turn=-6),
            fan(196, 760, 62, 6), fan(690, 770, 62, -10),
            dim("d", 452, 500, 640, "#2a0f14", 0.82),
        ]
    )  # fmt: skip


def is_warned(hero: str) -> str:
    """The medal goes first. Somebody your age holds you back."""
    pal = other(hero)
    return "".join(
        [
            wall(424, 470, "w2"), boards(424, 470, 760),
            regular(3, 380, 300, 0.46, face_="calm", flip=True), regular(9, 30, 280, 0.44, face_="laugh"),
            grade("#eeb079", 0.5),
            figure(hero, 296, 352, 0.76, Pose(left=((-150, 150), (-136, 214)), right=((140, 130), (166, 60)), legs=(((-40, 300), (-70, 360)), ((60, 296), (92, 350)))), gaze=(13, -2), brows=6, mouth="grin", lean=5),
            figure(pal, 100, 624, 0.62, Pose(left=((-140, 130), (-96, 176)), right=((206, 20), (166, -158))), eyes="wide", gaze=(12, -12), mouth="rest", brows=12, wears_medal=False),
            tabletop(60, 728, 460, 60), fan(66, 700, 44, -6),
            shine("m", 262, 446, 90, "#ffe59a", 0.55),
            dim("e", 220, 400, 560, "#2a0f14", 0.7),
        ]
    )  # fmt: skip


def deals(hero: str) -> str:
    """He fills his mate, and doesn't look."""
    steam = "".join(
        stroke(f"M{x} {y}q-12 -16 0 -32t0 -32", 5, "#fff4e2") for x, y in [(128, 384), (152, 372)]
    )
    return "".join(
        [
            wall(424, 430, "w3"), hanging(212, 60, 0.9, 700),
            grade("#dfa877", 0.6),
            figure("roca", 226, 306, 0.78, Pose(left=((-176, 150), (-104, 226)), right=((168, 120), (56, 92)), held=mate(-106, 202, 1.05)), eyes="down", nod=-4),
            put(270, 372, thermos(0, 60, 0.74), turn=-112), stroke("M168 402Q152 404 150 424", 7, "#bfe3ee"),
            clear(steam, 0.7),
            tabletop(212, 500, 560, 130),
            back(168, 548, 52, 74), back(214, 556, 52, 96), back(262, 548, 52, 84), back(330, 530, 44, 20), beans(12, 60, 566, 74, 42, 0.8),
            figure(hero, 214, 700, 0.72, Pose(), behind=True),
            dim("f", 220, 330, 560, "#2a0f14", 0.75),
        ]
    )  # fmt: skip


# --- 29 to 0 ------------------------------------------------------------------------------------


def accepts(hero: str) -> str:
    """The first mano: yes to everything."""
    return "".join(
        [
            rays(250, 330, ("#f6b93b", "#fccb5e"), 18, 4), dots("q", 0, 300, 860, 270, "#ec9d2c", 18, (0.4, 7)),
            figure(hero, 200, 372, 0.74, Pose(left=((-168, 40), (-176, -96)), right=((150, 30), (188, -78))), eyes="wide", mouth="laugh", brows=16, nod=-6),
            figure("roca", 680, 352, 0.66, Pose(left=((-190, 120), (-196, 214)), right=((172, 180), (96, 220)))),
            tabletop(430, 470, 1060, 130),
            boom(466, 508, 104, "#fff4e2", 13, 0.68, 3, 7, 0.62), card("1-espada", 470, 494, 74, 12),
            beans(11, 726, 550, 140, 62, 1.1),
            shout("¡QUIERO!", 436, 84, 0.94, turn=-4, arc=12),
        ]
    )  # fmt: skip


def loses_it_all(hero: str) -> str:
    """Two more manos, a slice each: 22, and 29. On the other side there are none."""
    left, right = "M-10 -10H470L380 440H-10Z", "M470 -10H880V440H380Z"
    first = "".join(
        [
            rays(200, 190, ("#d2453a", "#dd5b48"), 16, 8), speed(200, 200, 150, "#f7a08a", 34, 5),
            card("1-basto", 120, 142, 104, -18), card("7-espada", 232, 128, 104, 10),
            limb([(-40, -20), (40, 20), (110, 96)], 60, ("#6b4c3f", "#4b352d", "#8a6655"), "#07080a"), disc(140, 116, 32, "#fafbfc", 8, "#07080a"),
            rect(-10, 336, 500, 120, "#3a8a5f"), stroke("M-10 334H480", 8, INK), beans(22, 220, 400, 250, 120, 1.25),
        ]
    )  # fmt: skip
    second = "".join(
        [
            rect(370, -10, 520, 460, "#4a5a94"), dots("s", 370, 0, 500, 330, "#3f4d84", 18, (7, 1)),
            figure(hero, 712, 224, 0.62, Pose(left=((-150, 130), (-130, 214)), right=((126, 180), (-46, 126))), eyes="wide", mouth="tight", gaze=(-14, 13), brows=6),
            rect(370, 336, 520, 120, "#2f7450"), stroke("M370 334H880", 8, INK), beans(29, 512, 402, 170, 150, 0.98, 9),
            limb([(360, 300), (400, 330), (430, 364)], 46, ("#6b4c3f", "#4b352d", "#8a6655"), "#07080a"), disc(440, 380, 25, "#fafbfc", 7, "#07080a"),
            grade("#c5cdf2", 0.35),
        ]
    )  # fmt: skip
    return (
        f'<clipPath id="l"><path d="{left}"/></clipPath><clipPath id="r"><path d="{right}"/></clipPath>'
        f'<g clip-path="url(#l)">{first}</g><g clip-path="url(#r)">{second}</g>{stroke("M470 -10L380 440", 20, INK)}{stroke("M470 -10L380 440", 9, "#f6ecd6")}'
    )  # fmt: skip


def gets_up(hero: str) -> str:
    """One card without looking at it, and he is already leaving. As always."""
    return "".join(
        [
            wall(860, 360, "w4"), boards(860, 360, 570),
            group(120, 260, 0.36, (2, 4, 6), ("laugh", "calm")), group(770, 250, 0.36, (11, 3, 5), ("calm", "laugh")),
            hanging(470, 40, 0.9, 700), grade("#c98d74", 0.75),
            chair(640, 470, 0.8),
            figure("roca", 510, 256, 0.7, Pose(left=((-196, 130), (-190, 276)), right=((178, 150), (128, 214)), legs=STANDING, held=mate(130, 190, 1)), eyes="down", nod=6, lean=4),
            tabletop(380, 458, 760, 100), card("3-copa", 380, 500, 50, 24), beans(29, 606, 536, 150, 84, 0.8, 9), back(468, 516, 38, 80), back(500, 520, 38, 100),
            figure(hero, 140, 520, 0.72, Pose(), behind=True, nod=6),
            dim("g", 480, 260, 620, "#2a0f14", 0.75),
        ]
    )  # fmt: skip


# --- The bluff ----------------------------------------------------------------------------------


def bad_cards(hero: str) -> str:
    """A five and two fours. Behind them, his back."""
    del hero
    thumb = "".join(
        limb([(s * 330 + 250, 600), (s * 220 + 250, 520)], 66, ("#8a7fa8", "#655c86", "#a79fc4"), INK)
        + disc(s * 158 + 250, 462, 46, "#fff4ec", 9, INK) + stroke(f"M{s * 150 + 250} 440L{s * 104 + 250} 408", 34, INK) + stroke(f"M{s * 150 + 250} 442L{s * 104 + 250} 408", 18, "#fff4ec")
        for s in (-1, 1)
    )  # fmt: skip
    del thumb
    return "".join(
        [
            rect(-10, -10, 520, 580, "#2c6b57"), dots("k", 0, 0, 500, 560, "#255c4b", 20, (7, 1.4)),
            shine("t", 250, 260, 320, "#8fe0b0", 0.4),
            card("5-basto", 104, 318, 188, -21), card("4-oro", 396, 318, 188, 21), card("4-copa", 250, 276, 194),
            dim("h", 250, 270, 430, "#0b1f1a", 0.75),
        ]
    )  # fmt: skip


def bites(hero: str) -> str:
    """The lip."""
    sweat = put(292, 128, outlined("M0 -34C14 -10 20 0 18 14C14 32 -14 32 -18 14C-20 0 -14 -10 0 -34Z", "#9fd6ee", 6, INK), size=0.9)  # fmt: skip
    return "".join(
        [
            rect(-10, -10, 370, 580, "#5d4a86"),
            f'<g transform="translate(172 536) scale(2.15)">{head(hero, mouth="bite", gaze=(9, 9), brows=2)}</g>',
            sweat, grade("#d9c6ee", 0.5),
            stroke("M60 452Q46 470 58 490M300 440Q316 458 304 480", 7, INK),
        ]
    )  # fmt: skip


def fly(
    draw: random.Random, x: float, y: float, near: float, far: float, clear_of: tuple[float, float, float]
) -> tuple[float, float]:  # fmt: skip
    """Where something goes that jumped from a blow at x, y: never over what is seen at `clear_of`."""
    cx, cy, away = clear_of
    while True:
        a, r = math.radians(draw.uniform(-175, -5)), draw.uniform(near, far)
        at = (x + r * math.cos(a) * 1.25, y + r * math.sin(a) * 0.8)
        if math.dist(at, (cx, cy)) > away:
            return at


def truco(hero: str) -> str:
    """On your feet, and the whole club turns round."""
    crowd = [
        (80, 470, 0.6, 2, 8),
        (782, 456, 0.6, 3, -8),
        (210, 380, 0.46, 6, 4),
        (660, 372, 0.46, 4, -4),
    ]
    loose = random.Random(6)  # noqa: S311
    flying = "".join(put(*fly(loose, 212, 850, 150, 470, (400, 560, 210)), beans(1, 0, 0, 1, 1, 1.4, i), turn=loose.uniform(-80, 80)) for i in range(17))  # fmt: skip
    return "".join(
        [
            rays(430, 560, ("#e2432f", "#f05a3c"), 22, 3), dots("z", 0, 420, 860, 420, "#c93322", 20, (0.4, 8)), speed(430, 520, 400, "#ffd873", 64, 8, 0.95),
            *(regular(s, x, y, z, face_="gape", turn=t, flip=x > 430) for x, y, z, s, t in crowd),
            figure(hero, 430, 560, 1.12, Pose(left=((-190, 120), (-196, 262)), right=((176, 20), (176, -150)), point=(None, (182, -204))), eyes="narrow", mouth="laugh", brows=2, nod=-3),
            tabletop(430, 834, 1040, 180),
            boom(212, 852, 92, "#fff4e2", 13, 0.62, 4, 7, 0.5), disc(212, 846, 34, "#fdf1ea" if hero == "novata" else "#eafbfb", 8, "#280e25"),
            flying, back(330, 760, 58, -30), back(560, 746, 58, 24), card("3-copa", 612, 896, 84, 14),
            mate(738, 742, 1.25, 58), *(stroke(d, 7, INK) for d in ("M690 690Q706 672 726 668", "M800 800Q812 786 812 768")),
            shout("¡TRUCO!", 430, 122, 1.4, turn=-5, arc=22),
        ]
    )  # fmt: skip


def looks(hero: str) -> str:
    """For the first time, at you."""
    del hero
    return "".join(
        [
            rect(-10, -10, 880, 270, "#3b2c4f"), speed(430, 130, 420, "#5d4a86", 50, 4, 0.5),
            f'<g transform="translate(430 470) scale(1.95)">{head("roca", eyes="wide", brows=-4)}</g>',
            grade("#d9cdf0", 0.35),
        ]
    )  # fmt: skip


def folds(hero: str) -> str:
    del hero
    return "".join(
        [
            rect(-10, -10, 520, 500, "#4c6f8f"), dots("o", 0, 0, 500, 480, "#41617f", 18, (7, 1)), glow("i", 250, 200, 320, "#a8cbe0", 0.6),
            figure("roca", 206, 266, 0.66, Pose(left=((-178, 150), (-118, 252)), right=((178, 160), (130, 236))), eyes="narrow"),
            tabletop(250, 370, 640, 120), back(160, 408, 50, 76), back(204, 416, 50, 92), back(250, 408, 50, 104),
            beans(1, 410, 424, 10, 10, 1.2),
        ]
    )  # fmt: skip


def the_four(hero: str) -> str:
    del hero
    return "".join(
        [
            rays(174, 230, ("#2e7a5c", "#276a50"), 20, 5),
            boom(174, 226, 208, "#fff1c4", 15, 0.7, 5, 9, 1), boom(174, 226, 162, "#f2b233", 13, 0.74, 9, 0, 1),
            card("4-copa", 174, 222, 176, 8),
        ]
    )  # fmt: skip


def trembles(hero: str) -> str:
    """The moustache."""
    del hero
    waves = "".join(stroke(f"M{x} {y}q{12 * s} 14 0 28t0 28", 8, INK) for x, y, s in [(96, 50, -1), (56, 42, -1), (764, 50, 1), (804, 42, 1)])  # fmt: skip
    return "".join(
        [
            rect(-10, -10, 880, 200, "#c9743f"),
            f'<g transform="translate(430 284) scale(1.75) rotate(3)">{head("roca", eyes="narrow")}</g>',
            waves,
        ]
    )


def laughs(hero: str) -> str:
    del hero
    loose = random.Random(9)  # noqa: S311
    flying = "".join(put(*fly(loose, 262, 548, 110, 400, (430, 280, 190)), beans(1, 0, 0, 1, 1, 1.2, i), turn=loose.uniform(-80, 80)) for i in range(14))  # fmt: skip
    return "".join(
        [
            rays(430, 330, ("#f08a3c", "#f79d4f"), 20, 4), dots("joy", 0, 250, 860, 370, "#e2703c", 20, (0.4, 7.6)),
            regular(2, 92, 320, 0.58, face_="gape", turn=6), regular(3, 770, 316, 0.58, face_="gape", turn=-6, flip=True),
            regular(6, 214, 262, 0.42, face_="gape"), regular(4, 650, 258, 0.42, face_="gape", flip=True),
            figure("roca", 430, 376, 0.94, Pose(left=((-196, 90), (-170, 196)), right=((178, 170), (40, 178))), eyes="shut", mouth="laugh", brows=18, nod=-9),
            tabletop(430, 530, 1100, 120), boom(262, 552, 70, "#fff4e2", 11, 0.62, 4, 6, 0.5), disc(262, 548, 28, "#fafbfc", 7, "#07080a"),
            flying, card("4-copa", 560, 570, 62, 14),
        ]
    )  # fmt: skip


# Pages of 900 x 1600, with a margin of 20 and 12 between the drawings.
PAGES = [
    [
        Panel("arrives", (20, 20, 860, 768), arrives, cut=((0, 0), (0, 0), (0, 22), (0, 0))),
        Panel("moves_in", (20, 790, 572, 790), moves_in, cut=((0, 0), (0, 14), (26, 0), (0, 0))),
        Panel(
            "window",
            (580, 780, 300, 800),
            sees_the_club,
            hero=False,
            cut=((22, 24), (0, 0), (0, 0), (0, 0)),
        ),  # fmt: skip
    ],
    [
        Panel(
            "inside", (20, 20, 860, 800), inside, hero=False, cut=((0, 0), (0, 0), (0, 0), (0, 22))
        ),
        Panel("warned", (20, 812, 440, 768), is_warned, cut=((0, 0), (0, 10), (30, 0), (0, 0))),
        Panel("deals", (440, 832, 440, 748), deals, cut=((30, 0), (0, 0), (0, 0), (0, 0))),
    ],
    [
        Panel("accepts", (20, 20, 860, 590), accepts, cut=((0, 0), (0, 0), (0, 18), (0, 0))),
        Panel("loses", (20, 604, 860, 428), loses_it_all, cut=((0, 18), (0, 0), (0, 0), (0, 0))),
        Panel("gets_up", (20, 1044, 860, 536), gets_up),
    ],
    [
        Panel(
            "cards",
            (20, 20, 510, 560),
            bad_cards,
            hero=False,
            cut=((0, 0), (0, 0), (30, 0), (0, 0)),
        ),  # fmt: skip
        Panel("lip", (512, 20, 368, 560), bites, cut=((30, 0), (0, 0), (0, 0), (0, 0))),
        Panel("truco", (20, 592, 860, 988), truco),
    ],
    [
        Panel(
            "looks", (20, 20, 860, 250), looks, hero=False, cut=((0, 0), (0, 0), (0, 20), (0, 0))
        ),
        Panel(
            "folds", (20, 282, 508, 470), folds, hero=False, cut=((0, 0), (0, 0), (0, 0), (0, 0))
        ),
        Panel(
            "four",
            (540, 262, 340, 490),
            the_four,
            hero=False,
            cut=((0, 20), (0, 0), (0, 0), (0, 0)),
        ),  # fmt: skip
        Panel("trembles", (20, 764, 860, 178), trembles, hero=False),
        Panel("laughs", (20, 954, 860, 626), laughs, hero=False),
    ],
]
