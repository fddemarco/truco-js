"""What the avatars' faces are drawn with: ink lines, eyes, brows and the mouths of the señas.

The mouths are Tiburón's (tiburon.py), the reference for the whole cast: `at` puts one on another
face. Shapes are lists of points joined by smooth curves; a point with a third value is a corner.
Ink lines are filled shapes whose width changes along the way, as a brush line does.

Right and left are the image's. In the rules they are the signaller's (Anexo C.1): their right is
the image's left, so 02 winks the image's left eye and 03 pulls the mouth to the image's left.
"""

# The drawing is SVG markup and tables of points: one element per line reads better than wrapped.
# ruff: noqa: E501

import math
from dataclasses import dataclass, field

C = 1  # marks a corner


def n(v: float) -> str:
    return f"{v:.1f}".rstrip("0").rstrip(".")


def curve(points: list[tuple], closed: bool = True) -> str:
    """A smooth path through the points (centripetal-ish Catmull-Rom), broken at the corners."""
    pts = [(p[0], p[1]) for p in points]
    corner = [len(p) > 2 for p in points]
    size = len(pts)

    def slope(i: int, side: int) -> tuple[float, float]:
        """The direction at a point; at a corner or an end, it looks to its own side only."""
        before, after = i - 1, i + 1
        if closed:
            before, after = before % size, after % size
        lone = corner[i] or before < 0 or after >= size
        if not lone:
            a, b, c = pts[before], pts[i], pts[after]
            d0 = math.dist(a, b) or 1
            d1 = math.dist(b, c) or 1
            # The nearer neighbour weighs more, so uneven points don't make bumps.
            ux = ((b[0] - a[0]) / d0 * d1 + (c[0] - b[0]) / d1 * d0) / (d0 + d1)
            uy = ((b[1] - a[1]) / d0 * d1 + (c[1] - b[1]) / d1 * d0) / (d0 + d1)
            length = math.hypot(ux, uy) or 1
            return ux / length, uy / length
        other = after if side > 0 else before
        near = pts[other]
        dx, dy = (near[0] - pts[i][0]) * side, (near[1] - pts[i][1]) * side
        length = math.hypot(dx, dy) or 1
        if corner[other] or (not closed and other in (0, size - 1)):
            return dx / length, dy / length
        # Leaves a corner on the arc that arrives at the next point with its own direction.
        nx, ny = slope(other, -side)
        dx, dy = dx / length, dy / length
        dot = nx * dx + ny * dy
        rx, ry = 2 * dot * dx - nx, 2 * dot * dy - ny
        return rx, ry

    d = f"M{n(pts[0][0])} {n(pts[0][1])}"
    for i in range(size if closed else size - 1):
        j = (i + 1) % size
        a, b = pts[i], pts[j]
        reach = math.dist(a, b) / 3
        s, e = slope(i, 1), slope(j, -1)
        d += (
            f"C{n(a[0] + s[0] * reach)} {n(a[1] + s[1] * reach)}"
            f" {n(b[0] - e[0] * reach)} {n(b[1] - e[1] * reach)} {n(b[0])} {n(b[1])}"
        )
    return d + ("Z" if closed else "")


def brush(points: list[tuple[float, float]], widths: list[float]) -> str:
    """An ink line along the points, as wide at each one as `widths` says."""
    if len(widths) != len(points):  # spread the widths evenly along the line
        spread = []
        for i in range(len(points)):
            t = i / (len(points) - 1) * (len(widths) - 1)
            k = min(int(t), len(widths) - 2)
            spread.append(widths[k] + (widths[k + 1] - widths[k]) * (t - k))
        widths = spread
    left, right = [], []
    for i, (x, y) in enumerate(points):
        a, b = points[max(i - 1, 0)], points[min(i + 1, len(points) - 1)]
        length = math.dist(a, b) or 1
        nx, ny = -(b[1] - a[1]) / length, (b[0] - a[0]) / length
        half = widths[i] / 2
        left.append((x + nx * half, y + ny * half))
        right.append((x - nx * half, y - ny * half))
    ends = [(*left[0], C), *left[1:-1], (*left[-1], C), (*right[-1], C)]
    return curve([*ends, *right[-2:0:-1], (*right[0], C)])


def shape(points: list[tuple], fill: str, extra: str = "") -> str:
    return f'<path fill="{fill}"{" " + extra if extra else ""} d="{curve(points)}"/>'


def ink(colour: str, *lines: tuple[list, list]) -> str:
    return f'<path fill="{colour}" d="{"".join(brush(p, w) for p, w in lines)}"/>'


def group(name: str, *parts: str) -> str:
    return f'<g id="{name}">\n' + "\n".join(parts) + "\n</g>"


def fill(d: str, colour: str, name: str = "") -> str:
    return f'<path{f" id={chr(34)}{name}{chr(34)}" if name else ""} fill="{colour}" d="{d}"/>'


def ellipse(x: float, y: float, rx: float, ry: float, colour: str, extra: str = "") -> str:
    return f'<ellipse cx="{n(x)}" cy="{n(y)}" rx="{n(rx)}" ry="{n(ry)}" fill="{colour}"{" " + extra if extra else ""}/>'


def mirror(points: list[tuple], axis: float) -> list[tuple]:
    return [(2 * axis - p[0], *p[1:]) for p in points]


def at(
    part: str, frm: tuple[float, float], to: tuple[float, float], size: float = 1, turn: float = 0
) -> str:
    """The part moved so that its point `frm` lands on `to`, scaled and turned around it."""
    spin = f" rotate({n(turn)})" if turn else ""
    return (
        f'<g transform="translate({n(to[0])} {n(to[1])}){spin} scale({size:g})'
        f' translate({n(-frm[0])} {n(-frm[1])})">\n{part}\n</g>'
    )


@dataclass(frozen=True)
class Look:
    """The colours of a face."""

    ink: str
    skin: str
    shade: str
    crease: str  # a wrinkle: the skin's shade, darker
    blush: str
    lip: str = "#dc8a8c"
    tongue: str = "#c96a6d"
    throat: str = "#3a171b"


@dataclass(frozen=True)
class Avatar:
    """A character whose hair, clothes and hands are in assets/bases/<id>.svg, without a face."""

    id: str
    name: str
    frame: tuple[float, float, float]  # the table's square: x, y and side, in the base's units
    rest: dict[str, str]  # the parts of the resting face, from back to front
    senas: dict[str, dict[str, str]]  # by seña, the parts it changes ("" takes one away)
    over: set[str] = field(default_factory=set)  # parts drawn over the hair or the hat too
    body: str = ""  # the hair and the clothes, when they are drawn by the script and not in a file


def creases(look: Look, *lines: tuple[list, list]) -> str:
    return fill("".join(brush(p, w) for p, w in lines), look.crease)


# --- Eyes -------------------------------------------------------------------------------------


def dot_eye(
    look: Look, side: str, x: float, y: float, rx: float, ry: float, *lines: tuple[list, list]
) -> str:
    """A dark oval with a shine, and the ink lines of its lid and lashes."""
    return group(
        f"eye-{side}",
        ellipse(x, y, rx, ry, look.ink),
        *([ink(look.ink, *lines)] if lines else []),
        ellipse(x - rx * 0.3, y - ry * 0.42, rx * 0.29, ry * 0.25, "#fff"),
    )


def wink(look: Look, x: float, y: float, half: float, weight: float, *lashes: tuple) -> str:
    """The closed left eye: an arch, as Tiburón's."""
    lid = [(x - half, y + half * 0.24), (x - half * 0.55, y - half * 0.12), (x, y - half * 0.22),
           (x + half * 0.55, y - half * 0.04), (x + half, y + half * 0.36)]  # fmt: skip
    return group(
        "eye-left",
        ink(look.ink, (lid, [weight * 0.45, weight, weight * 1.1, weight, weight * 0.35]), *lashes),
    )


def narrow_dot(
    look: Look, side: str, x: float, y: float, rx: float, ry: float, weight: float
) -> str:
    """The dark oval between a lid that comes down to the nose and a cheek pushed up."""
    inner = 1 if side == "left" else -1
    top, low = y - ry * 0.34, y + ry * 0.5
    lid = [
        (x - inner * rx * 1.9, top - ry * 0.3),
        (x, top - ry * 0.02),
        (x + inner * rx * 1.6, top + ry * 0.34),
    ]
    cheek = [
        (x - inner * rx * 1.4, low + ry * 0.12),
        (x, low - ry * 0.02),
        (x + inner * rx * 1.3, low + ry * 0.12),
    ]
    middle = [(x - rx, (top + low) / 2), (x - rx * 0.9, top), (x + rx * 0.9, top), (x + rx, (top + low) / 2),
              (x + rx * 0.8, low), (x - rx * 0.8, low)]  # fmt: skip
    return group(
        f"eye-{side}",
        shape(middle, look.ink),
        ink(look.ink, (lid, [weight * 0.4, weight * 1.1, weight * 0.7]), (cheek, [weight * 0.2, weight * 0.6, weight * 0.2])),
        ellipse(x - rx * 0.32, y - ry * 0.06, rx * 0.25, ry * 0.14, "#fff"),
    )  # fmt: skip


@dataclass(frozen=True)
class Pupil:
    """Where the eye looks (from its middle) and how big its pupil is."""

    dx: float
    dy: float
    rx: float
    ry: float
    star: bool = False


def round_eye(
    look: Look, side: str, x: float, y: float, rx: float, ry: float, pupil: Pupil, *,
    lid: float = 0, slant: float = 0, cheek: float = 0, weight: float = 5.4,
    tint: str = "#d3cee6", light: str = "#4c3a47",
) -> str:  # fmt: skip
    """A round white eye. `lid` and `cheek` are how much of it each one covers, from 0 to 1, and
    `slant` how far the lid comes down on the nose's side."""
    inner = 1 if side == "left" else -1

    def upper(t: float) -> float:
        round_ = y - ry * math.sqrt(1 - t * t)
        line_ = y - ry + 2 * ry * lid + slant * t * inner - ry * 0.16 * (1 - t * t)
        return max(round_, line_) if lid else round_

    def lower(t: float) -> float:
        round_ = y + ry * math.sqrt(1 - t * t)
        return min(round_, y + ry - 2 * ry * cheek - ry * 0.12 * (1 - t * t)) if cheek else round_

    ts = [-math.cos(math.pi * i / 24) for i in range(25)]
    ts = [t for t in ts if lower(t) - upper(t) > -0.01]
    top = [(x + rx * t, upper(t)) for t in ts]
    low = [(x + rx * t, lower(t)) for t in ts]
    ball = curve([*top, *low[-2:0:-1]])
    px, py = x + pupil.dx, y + pupil.dy
    shade = [
        *top,
        *[
            (a, b + ry * 0.34 * math.sin(math.pi * i / (len(top) - 1)) ** 0.6)
            for i, (a, b) in enumerate(top)
        ][::-1],
    ]
    shines = [
        ellipse(
            px - pupil.rx * 0.42, py - pupil.ry * 0.5, pupil.rx * 0.36, pupil.ry * 0.29, "#fff"
        ),
        ellipse(
            px + pupil.rx * 0.48, py + pupil.ry * 0.5, pupil.rx * 0.17, pupil.ry * 0.14, "#fff"
        ),
    ]
    if pupil.star:
        a, b = pupil.rx * 0.72, pupil.ry * 0.74
        cx, cy = px + pupil.rx * 0.06, py + pupil.ry * 0.04
        shines.insert(
            0,
            fill(
                f"M{n(cx)} {n(cy - b)}Q{n(cx + a * 0.14)} {n(cy - b * 0.14)} {n(cx + a)} {n(cy)}Q{n(cx + a * 0.14)} {n(cy + b * 0.14)} {n(cx)} {n(cy + b)}"
                f"Q{n(cx - a * 0.14)} {n(cy + b * 0.14)} {n(cx - a)} {n(cy)}Q{n(cx - a * 0.14)} {n(cy - b * 0.14)} {n(cx)} {n(cy - b)}Z",
                "#fff",
            ),
        )
    heavy = weight * (1.45 if lid else 1)
    return group(
        f"eye-{side}",
        f'<clipPath id="ball-{side}"><path d="{ball}"/></clipPath>',
        fill(ball, "#fff"),
        f'<g clip-path="url(#ball-{side})">',
        shape(shade, tint),
        ellipse(px, py, pupil.rx, pupil.ry, look.ink),
        ellipse(px, py + pupil.ry * 0.46, pupil.rx * 0.74, pupil.ry * 0.42, light),
        *shines,
        "</g>",
        ink(look.ink, (low, [weight, weight * 0.9, weight * 0.8, weight * 0.9, weight]),
            (top, [weight, heavy, heavy, heavy, weight])),
        *[ellipse(*end, weight * 0.5, weight * 0.5, look.ink) for end in (top[0], top[-1])],
    )  # fmt: skip


def half_eye(
    look: Look, side: str, x: float, lid_y: float, drop: float, rx: float, reach: tuple[float, float],
    *, light: str = "#2f3335", shade: str = "#c4c3cb", cheek: float = 0, slant: float = 0,
) -> str:  # fmt: skip
    """Tiburón's resting eye: a straight heavy lid, the iris hanging from it and the outer lash.

    `reach` is where the lid begins (by the temple) and ends (by the nose), `drop` how far the iris hangs. `cheek` is how much of
    the iris the cheek covers and `slant` how far the lid comes down on the nose's side.
    """
    outer, nose = reach
    way = 1 if side == "left" else -1

    def lid(px: float) -> float:
        return lid_y + slant * (px - outer) / (nose - outer)

    bottom = lid(x) + drop
    iris = (
        f"M{n(x - rx)} {n(lid(x - rx))}C{n(x - rx * 0.98)} {n(lid_y + drop * 0.5)} {n(x - rx * 0.6)} {n(bottom)} {n(x)} {n(bottom)}"
        f"C{n(x + rx * 0.6)} {n(bottom)} {n(x + rx * 0.98)} {n(lid_y + drop * 0.5)} {n(x + rx)} {n(lid(x + rx))}Z"
    )
    start = outer + way * 15
    lash = [
        (start, lid_y + 1),
        (start + way * 3, lid_y + drop * 0.42),
        (start + way * 12, lid_y + drop * 0.82),
        (start + way * 27, lid_y + drop * 1.12),
    ]
    cover = bottom - drop * cheek
    parts = [
        shape(
            [
                (start, lid(start), C),
                (x - way * rx, lid(x), C),
                (x - way * rx, lid(x) + 6.5, C),
                (start + way * 4, lid(start) + 11, C),
            ],
            shade,
        ),
        f'<clipPath id="iris-shape-{side}"><path d="{iris}"/></clipPath>',
        f'<g id="iris-{side}"' + (f' clip-path="url(#iris-cut-{side})"' if cheek else "") + ">",
        fill(iris, look.ink),
        f'<g clip-path="url(#iris-shape-{side})">'
        + ellipse(x, bottom - drop * 0.14, rx * 0.82, drop * 0.36, light)
        + "</g>",
        f'<ellipse rx="5.6" ry="3.3" transform="translate({n(x + rx * 0.56)} {n(lid(x) + 8.4)}) rotate(-5)" fill="#fff"/>',
        "</g>",
        ink(look.ink, (lash[:3] if cheek else lash, [6.2, 5, 3.4, 0.3])),
        ink(
            look.ink,
            (
                [
                    (outer, lid(outer)),
                    ((outer + nose) / 2, lid((outer + nose) / 2) - 0.6),
                    (nose, lid(nose)),
                ],
                [6.4, 8, 7.4],
            ),
        ),
        *[ellipse(end, lid(end), 3.4, 3.6, look.ink) for end in (outer, nose)],
    ]
    if cheek:
        parts.insert(
            0,
            f'<clipPath id="iris-cut-{side}"><path d="M{n(x - 60)} {n(lid_y - 30)}H{n(x + 60)}V{n(cover)}H{n(x - 60)}Z"/></clipPath>',
        )
        parts.append(
            ink(
                look.ink,
                (
                    [
                        (x - way * rx * 1.7, cover + 4),
                        (x - way * rx * 0.6, cover),
                        (x + way * rx * 0.7, cover - 1),
                        (x + way * rx * 1.7, cover + 2),
                    ],
                    [0.6, 3.4, 3.4, 0.8],
                ),
            )
        )
    return group(f"eye-{side}", *parts)


# --- Señas ------------------------------------------------------------------------------------
# Tiburón's mouths, in his own frame: each one is put on another face by a point in its middle.


def grin_drawing(look: Look) -> str:
    return group(
        "mouth",
        fill("M211 363.4C221 368.4 234 371 248.5 372C238 377 220 377.4 211 363.4Z", look.shade),
        fill("M176.4 314.4C177.4 311 181.6 311.4 184.4 314C196 324.6 212 331 228 336.4C250 343.8 274"
             " 352.4 303.6 353C307.4 353.2 307.4 355.6 303.6 356C290 357.4 276 359.8 259 359.8"
             "C240 359.8 216 357 204.4 351C197 347 192 336.4 184.6 326C181.4 321.4 178.2 318 176.4 314.4Z", look.ink),
        fill("M195.6 328.4C212 336.6 232 342.4 250 347.4C260 350.2 270 352.4 280 355C268 356.2 255 356.4"
             " 243 355.4C228 354.2 213 351.6 205.6 346.6C201 343 198 336 195.6 328.4Z", "#fff"),
        ink(look.ink, ([(195.4, 328), (200, 335.4), (206.4, 339), (215.6, 341)], [2.4, 2.6, 1.6, 0.2]),
            ([(170, 317.6), (169.2, 311), (172.4, 306.8), (178.6, 305.8), (187.4, 309)], [0.4, 2.4, 2.9, 2.4, 0.3])),
    )  # fmt: skip


def grin(look: Look, to: tuple[float, float], size: float, side: str) -> str:
    """The smile that pulls one corner up (03 on the left, 04 on the right)."""
    placed = at(grin_drawing(look), (252, 341), to, size)
    if side == "left":
        return placed
    return f'<g transform="matrix(-1 0 0 1 {n(2 * to[0])} 0)">\n{placed}\n</g>'


def bite_drawing(look: Look) -> str:
    return group(
        "mouth",
        fill("M283 364.4C292 367.4 312 367.4 321 363.4C314 372.6 291 373 283 364.4Z", look.shade),
        fill("M226.4 347C226.8 344.4 229.8 343.8 231.8 345.6C237 348.6 248 348.8 257 345.2C272 339 284 332.4 301"
             " 332.4C316 332.4 326.6 341 331.2 348.2C332.2 350.6 329.6 351.6 327.8 350.2C324 352.6 321 355 317"
             " 357C313 359 309 359.6 304 359.6C292 359.6 283.6 353.2 272 351.8C261 350.6 246 352.6 235 351.6"
             "C229.4 351 226 349.8 226.4 347Z", look.ink),
        fill("M267.4 347.2C278 341.2 289 336.3 301 336.3C309.4 336.3 315.4 338.8 318.4 343C319.2 347.4 318 351"
             " 315 352.8C312 353.8 308.8 353.4 307.2 351.6C305 354.6 297.4 354.8 294.9 351.8C292.4 353.8 285 353"
             " 282.7 349.4C279 350.6 272 349.6 267.4 347.2Z", "#fff", "teeth"),
        ink(look.ink, ([(282, 339.6), (282.5, 345), (282.7, 350.4)], [1.7, 1.3, 1.9]),
            ([(294.4, 336), (295, 344), (294.9, 352.8)], [1.8, 1.3, 1.9]),
            ([(306.8, 335.6), (307.4, 344), (307.2, 352.8)], [1.8, 1.3, 1.9])),
    )  # fmt: skip


def bite(look: Look, to: tuple[float, float], size: float) -> str:
    """05: the upper teeth on the lower lip."""
    return at(bite_drawing(look), (284, 346), to, size)


def kiss_drawing(look: Look) -> str:
    return group(
        "mouth",
        fill(brush([(260.6, 377.4), (268.6, 380.8), (276.8, 377.8)], [0.4, 2.6, 0.4]), look.shade),
        fill("M259.6 334C264.6 339.6 274.6 342 274.8 350.4C275 356 268.2 356.4 268 361.4C268 366.4 274 367.4 280.4"
             " 364.6C276 372.4 263.4 373.4 260.6 364.4C258.6 357 264 353 270 351C261 350 254.6 342.6 259.6 334Z", look.lip),
        ink(look.ink, ([(281, 337), (275.6, 331.2), (268, 328.4), (260.6, 331), (256.4, 338), (258.2, 345), (264, 349.6),
              (272.4, 351)], [0.6, 3.6, 4.2, 4.8, 5, 5, 5, 0.8]),
            ([(272.4, 351), (264, 354.2), (259.2, 360.6), (260, 367.6), (265.2, 372.4), (272, 373),
              (278.4, 369.8), (283.2, 363.4)], [0.8, 5, 4.8, 4.8, 4.8, 4.6, 3.8, 0.5])),
    )  # fmt: skip


def kiss(look: Look, to: tuple[float, float], size: float) -> str:
    """06: the lips forward."""
    return at(kiss_drawing(look), (268, 351), to, size)


def open_drawing(look: Look) -> str:
    return group(
        "mouth",
        fill("M266.4 367.6C273 368 280 367.4 286.4 366C282.4 374.6 270 375.4 266.4 367.6Z", look.shade),
        f'<path fill="{look.throat}" stroke="{look.ink}" stroke-width="4.4" d="M248.2 347.8C249.4 338.4 263 330.9 276 330.9'
        'C288.6 330.9 297.7 338 297.7 345C297.7 351.6 285 357.1 270 357.1C257 357.1 247.6 355 248.2 347.8Z"/>',
        fill("M258.4 339.4C264.6 335 270.6 333.1 276.4 333.1C282 333.1 287 334.8 290 337.6C279 336.4 268 336.8"
             " 258.4 339.4Z", "#fff", "teeth"),
        fill("M252.4 351.6C262 345.8 272 341.8 281 341.8C288 341.8 294.4 343.4 295.4 345.6C293.6 350.8 283 354.9"
             " 270.4 354.9C262 354.9 254.4 354.2 252.4 351.6Z", look.tongue, "tongue"),
    )  # fmt: skip


def open_mouth(look: Look, to: tuple[float, float], size: float) -> str:
    """07: the mouth a little open."""
    return at(open_drawing(look), (273, 344), to, size)


def wrinkles(look: Look, to: tuple[float, float], size: float, spread: float = 1) -> str:
    """12: the creases of a wrinkled nose, around its bridge. `spread` sets the side ones apart."""

    def out(points: list[tuple]) -> list[tuple]:
        return [(265 + (x - 265) * spread, y) for x, y in points]

    return at(group(
        "wrinkles",
        creases(
            look,
            ([(250.4, 267.6), (257, 262.8), (265, 261), (273, 262.8), (279, 267.2)], [0.4, 2.8, 3.6, 2.8, 0.4]),
            ([(253, 276), (259, 272.8), (265.4, 271.6), (272, 272.8), (278, 276)], [0.4, 2.4, 3, 2.4, 0.4]),
            ([(246, 226), (252, 233), (255.6, 241), (254, 250), (248.4, 256.6)], [0.4, 2.4, 3.2, 2.8, 0.4]),
            ([(284, 226), (278, 233), (274.4, 241), (276, 250), (281.6, 256.6)], [0.4, 2.4, 3.2, 2.8, 0.4]),
            (out([(233, 286), (222, 293), (208, 298)]), [0.4, 3, 0.4]),
            (out([(297, 286), (308, 293), (322, 298)]), [0.4, 3, 0.4]),
        ),
    ), (265, 262), to, size)  # fmt: skip


def rest_mouth(
    look: Look, x: float, y: float, half: float, weight: float, smug: bool = False
) -> str:
    """The closed mouth at rest: a line that goes up at the right end, a half-smile. (x, y) is the
    middle of the mouth and `half` half the width of a flat one: the smile is wider. `smug` is
    Tiburón's own line: longer, higher and steeper."""
    k = half / 33
    if smug:
        points = [(-38.15, 10.8), (-24, 9.9), (-10, 6.6), (4.85, 1.8), (22, -4.8), (38.15, -12.3)]
    else:
        points = [(-35.1, 7.8), (-22.1, 8), (-9.2, 6.4), (4.5, 3.2), (20.2, -1.6), (35.1, -8)]
        y += 5
    line_ = [(x + a * k, y + b * k) for a, b in points]
    ends = [ellipse(*end, weight * 0.5, weight * 0.5, look.ink) for end in (line_[0], line_[-1])]
    return group("mouth", ink(look.ink, (line_, [weight] * 6)), *ends)


def tight_mouth(look: Look, x: float, y: float, half: float, weight: float) -> str:
    """12: the mouth pressed and pushed up by the nose."""
    line_ = [
        (x - half, y + half * 0.1),
        (x - half * 0.45, y - half * 0.03),
        (x, y - half * 0.07),
        (x + half * 0.45, y - half * 0.03),
        (x + half, y + half * 0.1),
    ]
    return group(
        "mouth", ink(look.ink, (line_, [weight * 0.4, weight, weight, weight, weight * 0.4]))
    )


# --- A whole face -----------------------------------------------------------------------------


def move(part: str, dx: float, dy: float, turn: float = 0, about: tuple = (0, 0)) -> str:
    return at(part, about, (about[0] + dx, about[1] + dy), 1, turn)


def brow(look: Look, side: str, points: list[tuple], widths: list[float]) -> str:
    """An eyebrow from its outer tip to its round inner end."""
    x, y = points[-1][:2]
    return group(
        f"brow-{side}",
        ink(look.ink, (points, widths)),
        ellipse(x, y, widths[-1] * 0.5, widths[-1] * 0.5, look.ink),
    )


def soft_blush(look: Look, *cheeks: tuple[float, float, float, float]) -> str:
    return group("blush", *[ellipse(*cheek, look.blush) for cheek in cheeks])


def hatched_blush(look: Look, glow: str, size: float, *cheeks: tuple[float, float]) -> str:
    """Three slanted strokes on a soft pink patch."""
    strokes = [
        ([(x + d - 4.6 * size, y + 5.4 * size), (x + d, y), (x + d + 4.6 * size, y - 5.4 * size)], [1.6 * size, 3 * size, 1.6 * size])
        for x, y in cheeks
        for d in (-11 * size, 0, 11 * size)
    ]  # fmt: skip
    return group(
        "blush",
        f'<radialGradient id="glow"><stop offset="0.35" stop-color="{glow}" stop-opacity="0.6"/>'
        f'<stop offset="1" stop-color="{glow}" stop-opacity="0"/></radialGradient>',
        *[ellipse(x, y, 29 * size, 15 * size, "url(#glow)") for x, y in cheeks],
        ink(look.blush, *strokes),
    )


def slashed_blush(look: Look, *cheeks: tuple[float, float]) -> str:
    """Tiburón's two slanted strokes."""
    d = "".join(
        f"M{n(x + dx - 3.8)} {n(y + 8.4)}L{n(x + dx + 3.8)} {n(y - 8.4)}" for x, y in cheeks for dx in (-6.8, 6.8)
    )  # fmt: skip
    return f'<path id="blush" fill="none" stroke="{look.blush}" stroke-width="5.4" stroke-linecap="round" d="{d}"/>'


def face(
    look: Look,
    *,
    eyes: dict[str, str],
    brows: tuple[str, str],
    brow_at: tuple[tuple[float, float], tuple[float, float]],
    lift: float,
    frown: tuple[float, float, float],
    mouth: tuple[float, float],
    half: float,
    weight: float,
    size: float,
    bridge: tuple[float, float],
    back: dict[str, str],
    front: dict[str, str] | None = None,
    spread: float = 1,
    smug: bool = False,
) -> dict[str, dict[str, str]]:
    """The resting face and the parts that each seña changes: {"rest": ..., "senas": ...}.

    `eyes` has left, right, wide-left, wide-right, wink, narrow-left and narrow-right. `lift` is how
    high the brows go in 01 and `frown` how they move in 12 (towards the nose, down, turn).
    `mouth` is its middle, `size` how big Tiburón's mouths are on this face, and `bridge` where the
    nose wrinkles. `back` goes behind the eyes and `front` over everything. `smug` is Tiburón's
    half-smile.
    """
    left, right = brows
    dx, dy, turn = frown
    rest = {
        **back,
        "eye-left": eyes["left"],
        "eye-right": eyes["right"],
        "brow-left": left,
        "brow-right": right,
        "wrinkles": "",
        "mouth": rest_mouth(look, *mouth, half, weight, smug),
        **(front or {}),
    }
    senas = {
        "01": {
            "eye-left": eyes["wide-left"],
            "eye-right": eyes["wide-right"],
            "brow-left": move(left, 0, -lift),
            "brow-right": move(right, 0, -lift),
        },
        "02": {"eye-left": eyes["wink"], "brow-left": move(left, 0, lift * 0.25)},
        "03": {"mouth": grin(look, mouth, size, "left")},
        "04": {"mouth": grin(look, mouth, size, "right")},
        "05": {"mouth": bite(look, mouth, size)},
        "06": {"mouth": kiss(look, mouth, size)},
        "07": {"mouth": open_mouth(look, mouth, size)},
        "12": {
            "eye-left": eyes["narrow-left"],
            "eye-right": eyes["narrow-right"],
            "brow-left": move(left, dx, dy, turn, brow_at[0]),
            "brow-right": move(right, -dx, dy, -turn, brow_at[1]),
            "wrinkles": wrinkles(look, bridge, size, spread),
            "mouth": tight_mouth(look, *mouth, half * 1.1, weight),
        },
    }
    return {"rest": rest, "senas": senas}
