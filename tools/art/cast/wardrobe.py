"""What the relatives of the cast are dressed with: heads, clothes and hair, over a base avatar.

A relative keeps the face of the avatar it comes from and wears something else. The clothes are the
traced ones of `assets/bases/` in other colours (`clothes`), or drawn here. There are three builds,
by the proportions of the avatars they come from:

- `puffy`: Novato, Maniaca and Fanfarrón. A ball on a line for a neck, with full sleeves.
- `stick`: Tiburón, Roca and Calculadora. A ball on a thick neck, with line arms and white hands.
- `full`: Cabulera, Cazadora, Sombra and Voltio. A head with ears and a neck.
"""

# The drawing is SVG markup and tables of points: one element per line reads better than wrapped.
# ruff: noqa: E501

import itertools
import math
import re
from dataclasses import fields
from pathlib import Path

from cast.kit import Avatar, C, Look, brush, curve, mirror, n

BASES = Path(__file__).resolve().parents[3] / "assets" / "bases"

Points = list[tuple]


def path(shape_: Points | str) -> str:
    """The `d` of a list of points, or the one given."""
    return shape_ if isinstance(shape_, str) else curve(shape_)


def flat(shape_: Points | str, colour: str, extra: str = "") -> str:
    return f'<path fill="{colour}"{" " + extra if extra else ""} d="{path(shape_)}"/>'


def line(points: Points, colour: str, widths: list[float]) -> str:
    return f'<path fill="{colour}" d="{brush(points, widths)}"/>'


def piece(
    name: str, shape_: Points | str, colour: str, ink: str, width: float, *inside: str
) -> str:
    """A flat shape with its ink outline. `inside` (shades, lights, stripes) is cut by the shape."""
    d = path(shape_)
    cut = (
        f'<clipPath id="{name}-cut"><path d="{d}"/></clipPath>\n<g clip-path="url(#{name}-cut)">\n'
        + "\n".join(inside)
        + "\n</g>\n"
        if inside
        else ""
    )
    return (
        f'<g id="{name}">\n<path fill="{colour}" d="{d}"/>\n{cut}'
        f'<path fill="none" stroke="{ink}" stroke-width="{width:g}" stroke-linejoin="round" stroke-linecap="round" d="{d}"/>\n</g>'
    )


def oval(x: float, y: float, rx: float, ry: float) -> str:
    return f"M{n(x - rx)} {n(y)}A{n(rx)} {n(ry)} 0 1 1 {n(x + rx)} {n(y)}A{n(rx)} {n(ry)} 0 1 1 {n(x - rx)} {n(y)}Z"


def head(
    x: float, y: float, rx: float, ry: float, skin: str, shade: str, ink: str, width: float
) -> str:
    """A ball with its shade at the right and below."""
    d = oval(x, y, rx, ry)
    lit = oval(x - rx * 0.09, y - ry * 0.07, rx * 0.985, ry * 0.985)
    return piece("head", d, shade, ink, width, flat(lit, skin))


def pompom(
    name: str, x: float, y: float, r: float, colours: tuple[str, str, str], ink: str, width: float
) -> str:
    """A woollen ball, as the one on Novato's hat."""
    ring: Points = []
    for i in range(9):
        a = math.tau * i / 9 - 0.6
        b = a + math.tau / 18
        ring += [
            (x + r * 0.9 * math.cos(a), y + r * 0.9 * math.sin(a), 1),
            (x + r * 1.1 * math.cos(b), y + r * 1.1 * math.sin(b)),
        ]
    base, dark, light = colours
    return piece(
        name, ring, base, ink, width,
        flat(oval(x + r * 0.35, y + r * 0.55, r * 1.05, r * 0.75), dark),
        flat(oval(x - r * 0.15, y - r * 0.1, r * 0.78, r * 0.72), base),
        flat(oval(x - r * 0.45, y - r * 0.5, r * 0.34, r * 0.24), light),
    )  # fmt: skip


def recolour(markup: str, colours: dict[str, str]) -> str:
    """The markup with its colours changed, all at once (so two can be swapped)."""
    if not colours:
        return markup
    wanted = {old.lower(): new for old, new in colours.items()}
    return re.sub(r"#[0-9a-fA-F]{6}\b", lambda m: wanted.get(m[0].lower(), m[0]), markup)


def traced(base: str) -> dict[str, str]:
    """The named parts of a traced body, by id."""
    body = (BASES / f"{base}.svg").read_text()
    parts: dict[str, str] = {}
    for m in re.finditer(r'<path id="([^"]+)"[^>]*/>|<g id="([^"]+)">.*?</g>', body, re.S):
        parts[m[1] or m[2]] = m[0]
    return parts


def clothes(
    base: str, cut: str, colours: dict[str, str] | None = None, without: tuple[str, ...] = (), name: str = "clothes",
    only: tuple[str, ...] = (),
) -> str:  # fmt: skip
    """What the traced avatar has inside `cut`, in other colours. The keys of `colours` are the ids
    of the parts; `without` leaves some out and `only` takes just those."""
    colours = colours or {}
    out = []
    for part, markup in traced(base).items():
        if part == "face-area" or part in without or (only and part not in only):
            continue
        if part in colours:
            markup = re.sub(r'fill="#[0-9a-fA-F]+"', f'fill="{colours[part]}"', markup, count=1)
        out.append(markup.replace(' id="', f' id="{name}-'))
    return (
        f'<clipPath id="{name}-cut"><path d="{cut}"/></clipPath>\n<g id="{name}" clip-path="url(#{name}-cut)">\n'
        + "\n".join(out)
        + "\n</g>"
    )


def dyed(base: str, colours: dict[str, str]) -> str:
    """The whole traced body with some of its parts, by id, in other colours."""
    markup = (BASES / f"{base}.svg").read_text()
    for part, colour in colours.items():
        markup = re.sub(rf'(id="{part}" fill=")#[0-9a-fA-F]+', rf"\g<1>{colour}", markup)
    return markup


def body(box: str, face_area: str, *layers: str) -> str:
    """A whole body, as the files in `assets/bases/` are."""
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box}">\n'
        + "\n".join(layer for layer in layers if layer)
        + f'\n<path id="face-area" fill="none" d="{face_area}"/>\n</svg>\n'
    )


# --- The puffy build --------------------------------------------------------------------------

PUFFY_BOX = "-100 -25 714 714"
UNDER_NOVATO = "M-100 366H614V700H-100Z"  # his hoodie, without his head
UNDER_MANIACA = "M-100 412H190V405H322V412H614V700H-100Z"
HANDS = ("silhouette", "skin", "skin-shade", "skin-light", "jacket", "red", "card", "card-edge")
AXIS = 256  # the middle of the puffy build
# The cards and the two hands, in the middle of the traced puffy bodies.
PUFFY_HANDS = (
    oval(204.5, 557, 44.5, 45) + oval(308, 557, 44.5, 45)
    + "M180 477L224 462L224 451L288 448L296 457L338 476L324 522L262 560H248L194 522Z"
)  # fmt: skip


def puffy_hands(skin: str, shade: str) -> str:
    return clothes(
        "novato", PUFFY_HANDS, {"skin": skin, "skin-shade": shade},
        name="hands", only=HANDS,
    )  # fmt: skip


def both(points: Points) -> tuple[Points, Points]:
    """The shape and the same one at the other side."""
    return points, mirror(points, AXIS)


def neck_line(ink: str, top: float = 380, end: float = 440) -> str:
    return flat(f"M250 {top}H262V{end - 8}L256 {end}L250 {end - 8}Z", ink)


# Maniaca's sleeves and cuffs, without the front of her jacket.
SLEEVES = (
    "M-100 400H142L156 488L163 545H204V603L194 609L180 620L184 630L174 648L154 672V700H-100Z"
    "M614 400H371L357 488L350 545H310V603L319 609L333 620L329 630L339 648L359 672V700H614Z"
)


def puffy_jersey(
    cloth: tuple[str, str, str], sleeves: tuple[str, str, str], skin: tuple[str, str], ink: str, *print_: str, trim: str = ""
) -> str:  # fmt: skip
    """A jersey with long sleeves: with a round neck in the colour `trim`, or a rolled one without it."""
    base, dark, light = cloth
    dyed = dict(zip(("jacket", "jacket-dark", "jacket-light"), sleeves, strict=True))
    front = [
        (204, 404, C), (178, 428), (144, 446, C), (156, 500), (158, 560), (158, 664, C),
        (256, 680), (354, 664, C), (354, 560), (356, 500), (368, 446, C), (334, 428), (308, 404, C),
    ]  # fmt: skip
    hem = [(156, 634, C), (256, 650), (356, 634, C), (358, 667, C), (256, 684), (154, 667, C)]
    rib = [2.4, 3.4, 2.4]
    if trim:
        neck = [
            piece("neckline", [(196, 406, C), (220, 432), (256, 441), (292, 432), (316, 406, C), (328, 414, C), (300, 448), (256, 458), (212, 448), (184, 414, C)], trim, ink, 6),
            flat([(200, 404, C), (222, 428), (256, 437), (290, 428), (312, 404, C)], skin[1]),
            neck_line(ink, end=444),
        ]  # fmt: skip
    else:
        roll = [
            (188, 384),
            (180, 408),
            (196, 430),
            (256, 442),
            (316, 430),
            (332, 408),
            (324, 384),
            (256, 372),
        ]
        neck = [piece(
            "roll", roll, base, ink, 7,
            flat([(180, 418), (256, 428), (332, 418), (340, 450), (256, 456), (172, 450)], dark),
            *[line([(256 + d * 0.92, 384), (256 + d, 412), (256 + d * 0.96, 440)], light, rib) for d in range(-64, 65, 16)],
        )]  # fmt: skip
    return "\n".join([
        piece(
            "front", front, base, ink, 7, *print_,
            flat([(170, 640), (190, 600), (256, 588), (322, 600), (342, 640), (342, 700), (170, 700)], dark, 'fill-opacity="0.75"'),
        ),
        piece("hem", hem, trim or base, ink, 7, *([] if trim else [line([(x, 636), (x, 660), (x, 684)], light, rib) for x in range(172, 346, 17)])),
        clothes("maniaca", SLEEVES, dyed, name="sleeves", only=("silhouette", "jacket", "jacket-dark", "jacket-light")),
        *[line(points, ink, [6, 6, 6]) for points in both([(146, 448), (158, 492), (165, 546)])],
        *[line(points, ink, [5, 8, 8, 6]) for points in both([(202, 606), (186, 622), (184, 646), (163, 669)])],
        *neck,
        puffy_hands(*skin),
    ])  # fmt: skip


def puffy_jacket(
    torso: tuple[str, str, str],
    arms: tuple[str, str, str],
    shirt: tuple[str, str],
    skin: tuple[str, str],
    ink: str,
    *patches: str,
    up: float = 13,
) -> str:
    """Maniaca's jacket with the sleeves in another colour, over a T-shirt."""

    def dyed(tones: tuple[str, str, str]) -> dict[str, str]:
        return {
            "jacket": tones[0],
            "jacket-dark": tones[1],
            "jacket-light": tones[2],
            "skin": shirt[0],
            "skin-shade": shirt[1],
            "skin-light": shirt[0],
        }

    left = "M-100 400H138L150 470L166 510L152 566L176 616L190 640L170 700H-100Z"
    right = "M614 400H374L362 470L346 510L360 566L336 616L322 640L342 700H614Z"
    return "\n".join([
        f'<g transform="translate(0 {-up})">',
        clothes("maniaca", UNDER_MANIACA, dyed(torso), name="jacket"),
        clothes("maniaca", left + right, dyed(arms), name="sleeves"),
        "</g>",
        neck_line(ink, end=446),
        *patches,
        puffy_hands(*skin),
    ])  # fmt: skip


def puffy_suit(
    cloth: tuple[str, str, str],
    lapel: str,
    shirt: tuple[str, str],
    tie: tuple[str, str],
    skin: tuple[str, str],
    ink: str,
    *pins: str,
) -> str:
    """A buttoned suit with a bow tie: Maniaca's sleeves, and a front drawn over her jacket."""
    base, dark, light = cloth
    dyed = {"jacket": base, "jacket-dark": dark, "jacket-light": light}
    front = [
        (204, 404, C),
        (150, 424),
        (140, 436, C),
        (164, 500),
        (150, 560),
        (184, 620),
        (168, 668, C),
        (256, 682),
        (344, 668, C),
        (328, 620),
        (362, 560),
        (348, 500),
        (372, 436, C),
        (362, 424),
        (308, 404, C),
    ]
    side = [
        (202, 402, C),
        (170, 420, C),
        (158, 462, C),
        (184, 470, C),
        (168, 486, C),
        (250, 612, C),
        (250, 560, C),
        (222, 470, C),
    ]
    bow = [
        (256, 428, C),
        (222, 408),
        (206, 412),
        (202, 430),
        (208, 448),
        (224, 450),
        (256, 436, C),
        (288, 450),
        (304, 448),
        (310, 430),
        (306, 412),
        (290, 408),
    ]
    return "\n".join([
        clothes("maniaca", "M-100 414H614V700H-100Z", dyed, without=("skin", "skin-shade", "skin-light", "gold"), name="suit"),
        piece(
            "front", front, base, ink, 7,
            flat([(330, 420), (322, 540), (340, 700), (400, 700), (400, 420)], dark),
            flat([(150, 650), (200, 612), (256, 616), (312, 612), (370, 650), (370, 700), (150, 700)], dark),
        ),
        piece("shirt", [(206, 400, C), (222, 470), (256, 600, C), (290, 470), (306, 400, C)], shirt[0], ink, 6, flat([(200, 400), (214, 452), (256, 462), (298, 452), (312, 400)], shirt[1])),
        *[piece(f"lapel-{i}", points, lapel, ink, 6.5) for i, points in enumerate(both(side))],
        neck_line(ink, end=432),
        piece("collar", [(222, 392, C), (208, 404, C), (226, 436, C), (252, 420, C)], shirt[0], ink, 5.5),
        piece("collar-right", mirror([(222, 392, C), (208, 404, C), (226, 436, C), (252, 420, C)], AXIS), shirt[0], ink, 5.5),
        piece("bow", bow, tie[0], ink, 6, flat([(200, 440), (230, 436), (256, 430), (282, 436), (312, 440), (312, 460), (200, 460)], tie[1])),
        piece("knot", oval(256, 431, 10, 11), tie[0], ink, 5),
        line([(256, 612), (257, 640), (256, 682)], ink, [3, 5, 4]),
        flat(oval(268, 640, 5, 5), ink),
        *pins,
        puffy_hands(*skin),
    ])  # fmt: skip


# Novato's woollen hat, down to the ink of its brim.
WOOLLEN_HAT = "M-100 -30H614V246H388L381 218L372 202L347 185L307 170L256 165L205 170L165 185L140 202L131 218L124 246H-100Z"  # fmt: skip


def woollen_hat(colours: tuple[str, str, str]) -> str:
    """Novato's hat, for another head of the same size."""
    dye = dict(zip(("hat", "hat-dark", "hat-light"), colours, strict=True))
    return clothes("novato", WOOLLEN_HAT, dye, name="hat", only=("silhouette", *dye))


def puffy_cap(colours: tuple[str, str, str], ink: str, *on_top: str) -> str:
    """A cap seen from the front, with a white panel, down to the raised brows. `on_top` goes on it:
    the badge, the sunglasses."""
    base, dark, light = colours
    dome = [
        (108, 188, C),
        (106, 136),
        (138, 78),
        (194, 42),
        (256, 32),
        (318, 42),
        (374, 78),
        (406, 136),
        (404, 188, C),
        (330, 152),
        (256, 144),
        (182, 152),
    ]
    panel = [
        (182, 150, C),
        (186, 98),
        (210, 56),
        (256, 41),
        (302, 56),
        (326, 98),
        (330, 150, C),
        (256, 140),
    ]
    peak = [
        (101, 190, C), (136, 146), (194, 125), (256, 119), (318, 125), (376, 146), (411, 190, C),
        (399, 206), (366, 187), (312, 168), (256, 162), (200, 168), (146, 187), (113, 206),
    ]  # fmt: skip
    return "\n".join([
        '<g id="cap" transform="translate(0 -14)">',
        piece(
            "dome", dome, base, ink, 7.5,
            flat([(350, 40), (372, 100), (368, 200), (430, 200), (430, 40)], dark), flat([(122, 146), (134, 104), (164, 72), (170, 84), (152, 120), (140, 152)], light),
        ),
        piece("panel", panel, "#fffaf0", ink, 6, flat([(300, 40), (314, 96), (308, 160), (350, 160), (350, 40)], "#d8d0dc")),
        piece("button", oval(256, 32, 14, 7), dark, ink, 6),
        piece(
            "peak", peak, base, ink, 7.5,
            flat([(90, 206), (140, 174), (198, 155), (256, 149), (314, 155), (372, 174), (422, 206), (422, 230), (90, 230)], dark), flat([(136, 160), (190, 138), (244, 131), (196, 147), (148, 168)], light),
        ),
        *on_top,
        "</g>",
    ])  # fmt: skip


def match_badge(ink: str) -> str:
    """A lit match on the front of the cap."""
    return (
        f'<g id="badge" transform="translate(252 90) rotate(20)"><path stroke="{ink}" stroke-width="13" stroke-linecap="round" d="M0 0V18"/><path stroke="#e9b98a" stroke-width="6" stroke-linecap="round" d="M0 0V18"/>'
        f'<path fill="#f0573f" stroke="{ink}" stroke-width="4.5" stroke-linejoin="round" d="M0 -32C14 -18 15 -8 12 0C9 8 -9 8 -12 0C-15 -8 -8 -14 0 -32Z"/><path fill="#ffd968" d="M1 -15C7 -7 6 1 0 2C-6 1 -6 -6 1 -15Z"/></g>'
    )


def raised_glasses(frame: str, lens: tuple[str, str], ink: str) -> str:
    """Sunglasses pushed up on the cap, so they never hide the eyes."""
    left = [(166, 104, C), (200, 90), (252, 88, C), (256, 116), (238, 142), (204, 146), (176, 132)]
    lenses = [
        piece(
            f"lens-{i}",
            points,
            lens[0],
            ink,
            14,
            flat(shine, lens[1]),
            f'<path fill="none" stroke="{frame}" stroke-width="6" d="{curve(points)}"/>',
        )
        for i, (points, shine) in enumerate(
            zip(
                twice(left, 269),
                (
                    [(186, 100, C), (206, 95, C), (190, 134, C), (178, 124, C)],
                    [(304, 95, C), (324, 95, C), (306, 140, C), (294, 130, C)],
                ),
                strict=True,
            )
        )
    ]
    bridge = [(250, 102), (269, 96), (288, 102)]
    arms = [[(170, 104), (154, 108), (144, 118)], [(368, 104), (384, 108), (394, 118)]]
    return "\n".join(['<g id="glasses" transform="translate(-13 -30)">', *[line(a, ink, [12, 11, 9]) for a in arms], *lenses, line(bridge, ink, [13, 13, 13]), line(bridge, frame, [5, 5, 5]), "</g>"])  # fmt: skip


def puffy_scarf(colours: tuple[str, str], shades: tuple[str, str], ink: str) -> str:
    """A knitted scarf in the two colours of a club, over whatever is worn."""
    a, b = colours
    ring = [
        (150, 372),
        (142, 396),
        (156, 424),
        (204, 446),
        (256, 452),
        (308, 446),
        (356, 424),
        (370, 396),
        (362, 372),
        (256, 392),
    ]
    tail = [(120, 420, C), (174, 424, C), (180, 500), (172, 584, C), (112, 580, C), (112, 500)]
    knot = [(118, 398), (112, 420), (124, 442), (156, 446), (178, 430), (176, 404), (150, 390)]
    fringe = [[(x, 578), (x - 1, 592), (x - 2, 602)] for x in (118, 131, 144, 157, 167)]
    return "\n".join([
        '<g id="scarf-worn">',
        *[line(points, ink, [9, 9, 7]) for points in fringe],
        piece(
            "scarf-tail", tail, a, ink, 7,
            *[f'<rect x="100" y="{y}" width="90" height="24" fill="{b}"/>' for y in (446, 494, 542)],
            flat([(160, 420), (164, 500), (154, 590), (190, 590), (190, 420)], shades[0], 'fill-opacity="0.45"'),
        ),
        piece(
            "scarf", ring, a, ink, 7,
            *[flat([(x, 360, C), (x + 26, 360, C), (x + 26 + d, 470, C), (x + d, 470, C)], b) for x, d in ((168, -22), (218, -8), (270, 8), (322, 22))],
            flat([(140, 426), (200, 436), (256, 440), (312, 436), (372, 426), (372, 470), (140, 470)], shades[1], 'fill-opacity="0.45"'),
            flat([(150, 366), (256, 408), (362, 366)], shades[1], 'fill-opacity="0.55"'),
        ),
        piece("scarf-knot", knot, a, ink, 7, flat([(130, 384, C), (156, 384, C), (150, 450, C), (124, 450, C)], b), flat([(110, 430), (150, 436), (184, 420), (184, 460), (110, 460)], shades[0], 'fill-opacity="0.45"')),
        "</g>",
    ])  # fmt: skip


# --- Badges ------------------------------------------------------------------------------------


def sun_badge(name: str, x: float, y: float, r: float, ink: str) -> str:
    """A golden sun with rays."""
    rays = "".join(
        f"M{n(x + r * 0.55 * math.cos(a - 0.2))} {n(y + r * 0.55 * math.sin(a - 0.2))}L{n(x + r * math.cos(a))} {n(y + r * math.sin(a))}"
        f"L{n(x + r * 0.55 * math.cos(a + 0.2))} {n(y + r * 0.55 * math.sin(a + 0.2))}Z"
        for a in (math.tau * i / 10 for i in range(10))
    )
    return (
        f'<g id="{name}"><path fill="#f3b93a" stroke="{ink}" stroke-width="{n(r * 0.16)}" stroke-linejoin="round" d="{rays}"/>'
        f'<circle cx="{n(x)}" cy="{n(y)}" r="{n(r * 0.58)}" fill="#ffd968" stroke="{ink}" stroke-width="{n(r * 0.16)}"/></g>'
    )


def crossed_matches(name: str, x: float, y: float, size: float, ink: str) -> str:
    """The champion's pin: two crossed matches, in gold."""
    stick = (
        f'<path stroke="{ink}" stroke-width="9" stroke-linecap="round" d="M0 -15V17"/><path stroke="#e9b949" stroke-width="4.6" stroke-linecap="round" d="M0 -15V17"/>'
        f'<ellipse cy="-17" rx="6" ry="7.6" fill="#ffe08a" stroke="{ink}" stroke-width="2.6"/>'
    )
    return (
        f'<g id="{name}" transform="translate({n(x)} {n(y)}) scale({size:g})">'
        f'<g transform="rotate(42)">{stick}</g><g transform="rotate(-42)">{stick}</g></g>'
    )


def curls(
    name: str,
    balls: list[tuple[float, float, float]],
    colours: tuple[str, str, str],
    ink: str,
    width: float,
) -> str:
    """A cloud of curls: balls that share one outline, darker at the bottom and lighter on top."""
    base, dark, light = colours
    ring = "".join(oval(x, y, r, r) for x, y, r in balls)
    edge = "".join(oval(x, y, r + width / 2, r + width / 2) for x, y, r in balls)
    inner = "".join(oval(x, y, r - width / 2, r - width / 2) for x, y, r in balls)
    lit = "".join(oval(x - r * 0.12, y - r * 0.2, r * 0.8, r * 0.76) for x, y, r in balls)
    shines = "".join(
        f'<path fill="none" stroke="{light}" stroke-width="{n(r * 0.16)}" stroke-linecap="round" d="M{n(x - r * 0.6)} {n(y - r * 0.12)}A{n(r * 0.62)} {n(r * 0.62)} 0 0 1 {n(x - r * 0.08)} {n(y - r * 0.62)}"/>'
        for x, y, r in balls
        if r > 17
    )
    return f'<g id="{name}">\n{flat(edge, ink)}\n{flat(ring, ink)}\n{flat(inner, dark)}\n{flat(lit, base)}\n{shines}\n</g>'


def eyes_of(avatar: Avatar) -> dict[str, str]:
    """The eyes of an avatar, as `kit.face` takes them."""
    wide, narrow = avatar.senas["01"], avatar.senas["12"]
    return {
        "left": avatar.rest["eye-left"], "right": avatar.rest["eye-right"], "wink": avatar.senas["02"]["eye-left"],
        "wide-left": wide["eye-left"], "wide-right": wide["eye-right"],
        "narrow-left": narrow["eye-left"], "narrow-right": narrow["eye-right"],
    }  # fmt: skip


# --- The stick build --------------------------------------------------------------------------

STICK_BOX = "-101 -27 713 713"
STICK_AXIS = 263


def twice(points: Points, axis: float = STICK_AXIS) -> tuple[Points, Points]:
    return points, mirror(points, axis)


def stick_neck(ink: str, end: float = 452) -> str:
    return flat(f"M253 385H273V{end - 20}L263 {end}L253 {end - 20}Z", ink)


def stick_hands(ink: str, skin: str, arms: bool = True) -> str:
    """The three cards and the white hands, with the forearms as two thick lines."""
    cards = "".join(
        f'<g transform="translate({x} {y}) rotate({turn})"><rect width="62" height="86" rx="4" fill="#d98d89" stroke="{ink}" stroke-width="5"/>'
        f'<rect x="5.5" y="5.5" width="51" height="75" rx="2" fill="#7a2025"/></g>'
        for x, y, turn in ((172, 524, -14), (221, 511, -2), (276, 507, 15))
    )
    forearms = "M104 612L92 646L196 604M422 612L434 646L330 604" if arms else ""
    return "\n".join([
        f'<path fill="none" stroke="{ink}" stroke-width="11" stroke-linejoin="round" stroke-linecap="round" d="{forearms}"/>' if arms else "",
        f'<g id="cards">{cards}</g>',
        *[
            f'<ellipse rx="37" ry="34" transform="translate({x} 598) rotate({turn})" fill="{skin}" stroke="{ink}" stroke-width="6.5"/>'
            for x, turn in ((214, -20), (311, 20))
        ],
    ])  # fmt: skip


def stick_tee(colours: tuple[str, str, str], trim: str, skin: str, ink: str, *print_: str) -> str:
    """A T-shirt, with the arms as lines."""
    base, dark, light = colours
    torso = [
        (212, 426, C),
        (170, 440),
        (146, 454, C),
        (156, 540),
        (172, 610),
        (168, 672, C),
        (263, 680),
        (358, 672, C),
        (354, 610),
        (370, 540),
        (380, 454, C),
        (356, 440),
        (314, 426, C),
        (290, 446),
        (263, 452),
        (236, 446),
    ]
    sleeve = [
        (172, 438, C),
        (134, 456),
        (106, 500),
        (82, 562, C),
        (118, 584),
        (160, 590, C),
        (166, 540),
        (176, 494),
    ]
    hem = [(82, 562, C), (118, 584), (160, 590, C), (161, 574, C), (124, 569), (89, 547, C)]
    sleeves = [
        piece(
            f"sleeve-{i}",
            points,
            base,
            ink,
            6.5,
            *print_,
            flat(shade, dark),
            flat(edge, trim),
            line(gleam, light, [2, 7, 2]),
        )
        for i, (points, edge, shade, gleam) in enumerate(
            zip(
                twice(sleeve),
                twice(hem),
                twice([(166, 450), (150, 510), (138, 600), (190, 600), (190, 450)]),
                twice([(96, 540), (112, 502), (134, 472)]),
                strict=True,
            )
        )
    ]
    return "\n".join([
        f'<path fill="none" stroke="{ink}" stroke-width="11" stroke-linejoin="round" stroke-linecap="round" d="M120 570L88 650L196 604M406 570L438 650L330 604"/>',
        piece(
            "shirt", torso, base, ink, 6.5, *print_,
            flat([(330, 440), (336, 540), (330, 700), (400, 700), (400, 440)], dark),
            flat([(150, 648), (220, 636), (300, 636), (370, 648), (370, 700), (150, 700)], dark),
        ),
        *sleeves,
        piece("neckline", [(212, 426, C), (236, 446), (263, 452), (290, 446), (314, 426, C), (326, 431, C), (298, 460), (263, 468), (228, 460), (200, 431, C)], trim, ink, 5.5),
        stick_neck(ink, 470),
        stick_hands(ink, skin, arms=False),
    ])  # fmt: skip


def stick_suit(
    cloth: tuple[str, str, str],
    shirt: tuple[str, str],
    tie: tuple[str, str] | None,
    skin: str,
    ink: str,
    *pins: str,
    lapel: str = "",
    collar: str = "",
) -> str:
    """A tailored jacket with lapels, the shirt's cuffs by the hands. Without a tie, a blouse."""
    base, dark, light = cloth
    lapel = lapel or base
    torso = [
        (206, 428, C),
        (164, 444),
        (138, 458, C),
        (150, 540),
        (174, 612),
        (162, 670, C),
        (263, 679),
        (364, 670, C),
        (352, 612),
        (376, 540),
        (388, 458, C),
        (362, 444),
        (320, 428, C),
    ]
    arm = [(152, 486), (118, 560), (100, 622), (128, 640), (176, 616)]
    arms = []
    for points in twice(arm):
        d = curve(points, closed=False)
        cap = 'fill="none" stroke-linecap="round" stroke-linejoin="round"'
        arms += [
            f'<path {cap} stroke="{ink}" stroke-width="67" d="{d}"/>',
            f'<path {cap} stroke="{dark}" stroke-width="54" d="{d}"/>',
            f'<path {cap} stroke="{base}" stroke-width="40" transform="translate(-4 -7)" d="{d}"/>',
        ]
    gleams = [line(p, light, [1, 5, 1]) for p in twice([(100, 580), (112, 540), (130, 500)])]
    folds = [
        line(p, ink, [0.6, 4, 0.6])
        for p in (
            *twice([(88, 604), (108, 598), (134, 606)]),
            *twice([(166, 520), (160, 552), (166, 582)]),
        )
    ]
    cuffs = [
        piece(f"cuff-{i}", p, shirt[0], ink, 5.5)
        for i, p in enumerate(twice([(168, 588, C), (186, 584, C), (194, 634, C), (174, 640, C)]))
    ]
    side = [
        (210, 422, C),
        (186, 440, C),
        (172, 476, C),
        (196, 486, C),
        (182, 500, C),
        (258, 640, C),
        (254, 560, C),
        (228, 480, C),
    ]
    point = [(240, 414, C), (220, 424, C), (232, 470, C), (263, 446, C)]
    knot = [(250, 452, C), (276, 452, C), (280, 466), (272, 480, C), (254, 480, C), (246, 466)]
    return "\n".join([
        *arms, *gleams,
        piece("jacket", torso, base, ink, 6.5, flat([(336, 440), (344, 540), (334, 700), (400, 700), (400, 440)], dark), flat([(150, 660), (220, 640), (300, 640), (370, 660), (370, 700), (150, 700)], dark)),
        *folds,
        piece("front", [(214, 424, C), (232, 490), (263, 640, C), (294, 490), (312, 424, C)], shirt[0], ink, 5, flat([(210, 420), (236, 474), (263, 478), (290, 474), (316, 420)], shirt[1])),
        piece("tie", [(254, 478, C), (272, 478, C), (282, 560), (263, 640, C), (244, 560)], tie[0], ink, 5, flat([(268, 470), (270, 560), (262, 650), (300, 650), (300, 470)], tie[1])) if tie else "",
        *[piece(f"lapel-{i}", p, lapel, ink, 6) for i, p in enumerate(twice(side))],
        stick_neck(ink, 458),
        *[piece(f"collar-{i}", p, collar or shirt[0], ink, 5.5) for i, p in enumerate(twice(point))],
        piece("knot", knot, tie[0], ink, 5) if tie else "",
        line([(263, 634), (262, 660), (264, 679)], ink, [3, 5, 4]),
        flat(oval(276, 656, 5.4, 5.4), ink),
        *pins,
        *cuffs,
        stick_hands(ink, skin, arms=False),
    ])  # fmt: skip


def stick_top(
    cloth: tuple[str, str, str], cuff: str, skin: str, ink: str, *print_: str, over: tuple[str, ...] = ()
) -> str:  # fmt: skip
    """A plain top with long sleeves, to dress. `print_` is cut by the cloth, and `over` goes on it,
    under the cards and the hands."""
    base, dark, light = cloth
    torso = [
        (212, 426, C), (168, 442), (142, 456, C), (154, 540), (174, 612), (162, 670, C), (263, 680),
        (364, 670, C), (352, 612), (372, 540), (384, 456, C), (358, 442), (314, 426, C), (290, 446), (263, 452), (236, 446),
    ]  # fmt: skip
    arm = [
        (164, 444, C), (130, 466), (104, 524), (76, 584), (66, 634), (92, 666), (146, 662), (198, 634, C),
        (184, 588, C), (150, 598), (142, 584), (160, 548), (172, 500),
    ]  # fmt: skip
    wrist = [(174, 586, C), (190, 582, C), (202, 634, C), (182, 646, C)]
    arms = [
        piece(
            f"arm-{i}", points, base, ink, 6.5, *print_,
            flat(shade, dark, 'fill-opacity="0.8"'), line(gleam, light, [1, 7, 1]),
        )
        for i, (points, shade, gleam) in enumerate(zip(
            twice(arm),
            twice([(60, 640), (110, 640), (160, 626), (200, 600), (210, 690), (60, 690)]),
            twice([(86, 596), (110, 538), (134, 482)]),
            strict=True,
        ))
    ]  # fmt: skip
    return "\n".join([
        *arms,
        piece(
            "torso", torso, base, ink, 6.5, *print_,
            flat([(334, 440), (340, 540), (332, 700), (400, 700), (400, 440)], dark, 'fill-opacity="0.8"'),
            flat([(150, 652), (220, 638), (300, 638), (370, 652), (370, 700), (150, 700)], dark, 'fill-opacity="0.8"'),
        ),
        *[line(p, ink, [0.6, 4, 0.6]) for p in twice([(166, 500), (160, 540), (168, 582)])],
        *over,
        *[piece(f"wrist-{i}", p, cuff, ink, 5.5) for i, p in enumerate(twice(wrist))],
        stick_hands(ink, skin, arms=False),
    ])  # fmt: skip


def checks(
    box: tuple[float, float, float, float], step: float, width: float, colour: str, opacity: float
) -> str:
    """The lines of a checked cloth."""
    x, y, right, bottom = box
    d = "".join(
        f"M{n(x + i * step)} {n(y)}V{n(bottom)}" for i in range(int((right - x) / step) + 1)
    )
    d += "".join(
        f"M{n(x)} {n(y + i * step)}H{n(right)}" for i in range(int((bottom - y) / step) + 1)
    )
    return f'<path fill="none" stroke="{colour}" stroke-width="{width:g}" stroke-opacity="{opacity:g}" d="{d}"/>'


# --- The full build ---------------------------------------------------------------------------

FULL_BOX = "0 0 1024 1024"
FULL_AXIS = 512


def swaps(before: Look, after: Look) -> dict[str, str]:
    """The colours that change from one look to another."""
    return {getattr(before, f.name): getattr(after, f.name) for f in fields(Look)}


def tinted(avatar: Avatar, colours: dict[str, str]) -> dict[str, dict]:
    """The face of an avatar in other colours: {"rest": ..., "senas": ...}."""
    return {
        "rest": {name: recolour(part, colours) for name, part in avatar.rest.items()},
        "senas": {
            sena: {name: recolour(part, colours) for name, part in parts.items()}
            for sena, parts in avatar.senas.items()
        },
    }


def reface(avatar: Avatar, parts: dict[str, str]) -> dict[str, dict]:
    """The avatar's face with other resting parts, also where a seña only moves them: the brows that
    go up, down or together are the new ones, moved the same way."""
    senas = {}
    for sena, changed in avatar.senas.items():
        senas[sena] = {
            name: part.replace(avatar.rest[name], parts[name]) if name in parts else part
            for name, part in changed.items()
        }
    return {"rest": {**avatar.rest, **parts}, "senas": senas}


def ears(left: float, right: float, y: float, skin: str, shade: str, ink: str) -> str:
    parts = []
    for i, (x, side) in enumerate(((left, 1), (right, -1))):
        bend = [
            (x + side * 14, y - 22),
            (x - side * 2, y - 26),
            (x - side * 8, y - 10),
            (x + side * 4, y + 4),
        ]
        parts.append(
            piece(
                f"ear-{i}",
                oval(x, y, 33, 49),
                skin,
                ink,
                9.5,
                flat(oval(x + side * 16, y + 8, 22, 34), shade),
                line(bend, ink, [1, 6, 6, 1]),
            )
        )
    return "\n".join(parts)


def full_top(
    cloth: tuple[str, str, str], cuff: tuple[str, str], skin: tuple[str, str], ink: str, *print_: str,
    over: tuple[str, ...] = (), top: float = 0, wrist: float = 0, veil: bool = False,
) -> str:  # fmt: skip
    """A plain top with long sleeves, to dress, and the neck. `print_` is cut by the cloth and `over`
    goes on it. `top` and `wrist` move the shoulders and the cuffs down, to meet the avatar's own.
    With `veil` the shade is a thin layer of ink, for a print of very different colours."""
    base, dark, light = cloth
    shaded, thin = (ink, 'fill-opacity="0.2"') if veil else (dark, 'fill-opacity="0.8"')
    torso = [
        (440, 604 + top, C), (384, 634 + top), (330, 652 + top), (318, 690 + top, C), (346, 800), (350, 900), (338, 1034, C),
        (512, 1046), (686, 1034, C), (674, 900), (678, 800), (706, 690 + top, C), (694, 652 + top), (640, 634 + top), (584, 604 + top, C),
        (552, 612 + top), (512, 622 + top), (472, 612 + top),
    ]  # fmt: skip
    arm = [
        (346, 646 + top, C), (302, 672 + top), (270, 750 + top * 0.7), (228, 868 + wrist), (212, 934 + wrist), (244, 978 + wrist), (330, 966 + wrist), (424, 930 + wrist, C),
        (408, 864 + wrist, C), (358, 882 + wrist), (336, 880 + wrist), (346, 830 + wrist * 0.6), (356, 770 + top * 0.6), (362, 710 + top),
    ]  # fmt: skip
    band = [
        (398, 858 + wrist, C),
        (420, 852 + wrist, C),
        (438, 926 + wrist, C),
        (414, 936 + wrist, C),
    ]
    arms = [
        piece(
            f"arm-{i}", points, base, ink, 9.5, *print_,
            flat(shade, shaded, thin), line(gleam, light, [1, 9, 1]),
        )
        for i, (points, shade, gleam) in enumerate(zip(
            twice(arm, FULL_AXIS),
            twice([(200, 940 + wrist), (260, 944 + wrist), (330, 920 + wrist), (430, 896 + wrist), (440, 1010 + wrist), (200, 1010 + wrist)], FULL_AXIS),
            twice([(244, 868 + wrist), (278, 776 + top * 0.6), (312, 690 + top)], FULL_AXIS),
            strict=True,
        ))
    ]  # fmt: skip
    neck = [
        (466, 566 + top, C),
        (466, 610 + top),
        (512, 634 + top),
        (558, 610 + top),
        (558, 566 + top, C),
    ]
    return "\n".join([
        piece(
            "torso", torso, base, ink, 9.5, *print_,
            flat([(620, 640), (628, 800), (612, 1050), (740, 1050), (740, 600)], shaded, thin),
        ),
        piece("neck", neck, skin[0], ink, 9, flat([(450, 560 + top), (574, 560 + top), (574, 600 + top), (512, 614 + top), (450, 600 + top)], skin[1])),
        *arms,
        *[line(p, ink, [1, 6, 1]) for p in twice([(236, 900 + wrist), (280, 896 + wrist), (322, 912 + wrist)], FULL_AXIS)],
        *over,
        *[piece(f"cuff-{i}", p, cuff[0], ink, 8, flat([(380, 914 + wrist), (650, 914 + wrist), (650, 960 + wrist), (380, 960 + wrist)], cuff[1])) for i, p in enumerate(twice(band, FULL_AXIS))],
    ])  # fmt: skip


SHOULDER = ("silhouette", "fleece", "fleece-dark", "jacket", "jacket-dark", "jacket-light")


def crew_jacket(colours: dict[str, str]) -> str:
    """Cazadora's jacket. Her ponytail hides its left shoulder, so that one is the other, mirrored."""
    bare = ("hair", "hair-dark", "hair-light", "earring")
    return "\n".join([
        clothes("cazadora", "M0 604H398V548H600V698H1024V1024H0Z", colours, bare, "jacket"),
        f'<g transform="translate(1024 0) scale(-1 1)">{clothes("cazadora", "M0 604H398V548H424V699H0Z", colours, name="shoulder", only=SHOULDER)}</g>',
    ])  # fmt: skip


# Cazadora's cards and hands.
FULL_HANDS = (
    oval(454, 890, 48, 40) + oval(566, 890, 48, 40)
    + "M414 789L463 773V763L546 759L550 771L603 790L584 880L520 896H490L440 880Z"
)  # fmt: skip


def cloud(
    name: str, points: list[tuple[float, float]], colours: tuple[str, str, str], ink: str, width: float, closed: str = "", *inside: str
) -> str:  # fmt: skip
    """Fluffy hair in one piece, as Maniaca's: a lump between each point and the next, clockwise.
    `closed` is the path from the last point back to the first one."""
    base, dark, light = colours
    d = f"M{n(points[0][0])} {n(points[0][1])}"
    for a, b in itertools.pairwise(points):
        r = math.dist(a, b) * 0.56
        d += f"A{n(r)} {n(r)} 0 0 1 {n(b[0])} {n(b[1])}"
    d += (closed or "") + "Z"
    lit = f'<path fill="{base}" transform="translate(-5 -12)" d="{d}"/>'
    rim = f'<path fill="none" stroke="{light}" stroke-width="{n(width * 1.1)}" transform="translate(7 9)" d="{d}"/>'
    return piece(name, d, dark, ink, width, lit, rim, *inside)
