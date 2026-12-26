"""What the victory scenes are drawn with: parts that move, flat inks with a black line, and what
several scenes share (the waves, the cover with a hole, the stars)."""

# ruff: noqa: E501

import math

from cast.kit import C, brush, curve, ellipse, n

INK, CREAM = "#14181a", "#f3e4c6"
# The hole of a cover, round: 100 units from its middle.
ROUND = "M100 0A100 100 0 1 0 -100 0A100 100 0 1 0 100 0Z"
SPAN = 1800  # half as wide as any window, and some more


def part(name: str, *inside: str, hidden: bool = False) -> str:
    off = ' visibility="hidden"' if hidden else ""
    return f'<g data-part="{name}"{off}>\n' + "\n".join(inside) + "\n</g>"


def put(x: float, y: float, *inside: str, turn: float = 0, size: float | str = 1) -> str:
    spin = f" rotate({n(turn)})" if turn else ""
    grow = f" scale({size})" if size != 1 else ""
    return f'<g transform="translate({n(x)} {n(y)}){spin}{grow}">' + "".join(inside) + "</g>"


def outlined(d: str, fill: str, width: float, colour: str = INK) -> str:
    return (
        f'<path fill="{fill}" stroke="{colour}" stroke-width="{width}" stroke-linejoin="round"'
        f' stroke-linecap="round" d="{d}"/>'
    )


def stroke(d: str, width: float, colour: str = INK) -> str:
    return (
        f'<path fill="none" stroke="{colour}" stroke-width="{width}" stroke-linejoin="round"'
        f' stroke-linecap="round" d="{d}"/>'
    )


def flat(d: str, colour: str) -> str:
    return f'<path fill="{colour}" d="{d}"/>'


def disc(x: float, y: float, r: float, fill: str, width: float = 0, colour: str = INK) -> str:
    line = f'stroke="{colour}" stroke-width="{width}"' if width else ""
    return ellipse(x, y, r, r, fill, line)


def box(
    x: float, y: float, w: float, h: float, fill: str, width: float = 0, r: float = 0, colour: str = INK
) -> str:  # fmt: skip
    line = f' stroke="{colour}" stroke-width="{width}"' if width else ""
    return f'<rect x="{n(x)}" y="{n(y)}" width="{n(w)}" height="{n(h)}" rx="{n(r)}" fill="{fill}"{line}/>'


def sky(colour: str) -> str:
    """A colour over the whole window, however tall."""
    return f'<rect x="{-SPAN}" y="-3000" width="{2 * SPAN}" height="5000" fill="{colour}"/>'


def poly(points: list[tuple[float, float]]) -> str:
    return "M" + "L".join(f"{n(x)} {n(y)}" for x, y in points) + "Z"


def star(points: int, big: float, small: float, turn: float = 0) -> list[tuple[float, float]]:
    out = []
    for i in range(points * 2):
        r = small if i % 2 else big
        a = math.pi * i / points + math.radians(turn)
        out.append((r * math.sin(a), -r * math.cos(a)))
    return out


def cover(colour: str, hole: str, ink: str = INK) -> str:
    """A colour over everything with a hole (about 100 units to each side) that grows and shrinks:
    it closes on the table, and opens on the scene and on the results. At nothing, it is shut."""
    far = 90_000
    return part(
        "cover",
        f'<path fill="{colour}" stroke="{ink}" stroke-width="7" vector-effect="non-scaling-stroke" fill-rule="evenodd" d="M{-far} {-far}H{far}V{far}H{-far}Z{hole}"/>',
        hidden=True,
    )


def shut(colour: str) -> str:
    """What the cover is when its hole is shut."""
    return part("shut", sky(colour), hidden=True)


def layers(back: list[str], front: list[str], over: list[str]) -> dict[str, str]:
    return {"back": "\n".join(back), "front": "\n".join(front), "over": "\n".join(over)}


def clouds(colour: str, *strokes: tuple[float, float, float, float]) -> str:
    return flat(
        "".join(
            brush([(x, y), (x + w * 0.3, y - 5), (x + w * 0.7, y + 4), (x + w, y)], [2, t, t * 0.8, 2])
            for x, y, w, t in strokes
        ),
        colour,
    )  # fmt: skip


__all__ = ["C", "brush", "curve", "ellipse", "n"]
