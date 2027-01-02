"""An avatar as one drawing: its whole portrait, without the cards and the hands.

The portrait (`assets/bases/<id>.svg`, or the body that `cast/<id>.py` draws, with its face) is one picture of colour
layers. The cards are taken out of it, and the clothes that they and the hands hid are painted
over them in the same inks (`Figure.patch`), and the window's edge cuts it above where the hands were. Nothing
is cut apart: it comes out as plain paths in the scene's own units, and the browser moves it by
bending all of their points at once (`$lib/victory/figure.ts`), so there are no joints to see.

Everything in a `Figure` is in the units of the portrait.
"""

# ruff: noqa: E501

import importlib
import io
import re
import xml.etree.ElementTree as ET
from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path

from cast.kit import Avatar, C, curve, ellipse
from svgelements import SVG, Close, CubicBezier, Matrix, Move, QuadraticBezier
from svgelements import Path as Shape

from victories.kit import flat, stroke

BASES = Path(__file__).resolve().parents[3] / "assets" / "bases"


@dataclass(frozen=True)
class Figure:
    id: str
    chin: tuple[float, float]  # the lowest point of the head's outline, on its axis
    face: tuple[float, float, float]  # the middle of the head and how big it is
    neck: float  # how far under the chin the body starts: from there down nothing leans
    edge: float  # where the window cuts it
    size: float  # from the portrait to the scene
    patch: Callable[[], str] = str  # what the cards and the hands hid
    over: str = ""  # the id of what is worn over that, if anything is
    eyes: str = "open"  # open, wide, shut (of joy) or wink
    mouth: str = "rest"  # rest, grin, laugh or gape
    smile: float = 1  # how big a laugh is
    mouth_at: tuple[float, float] = (0, 0)  # the middle of a laugh
    brows: float = 0  # how high both go
    brow: float = 0  # and the one on the right alone


# --- The expression ---------------------------------------------------------------------------------


def laugh(look, size: float) -> str:  # noqa: ANN001
    """A wide open smile, its middle at 0,0."""
    ring_ = [(-46, -14, C), (-20, -8), (0, -6), (20, -8), (46, -14, C), (40, 14), (18, 34), (0, 37), (-18, 34), (-40, 14)]  # fmt: skip
    d = curve(ring_)
    return f'<g transform="scale({size})">' + "".join(
        [
            flat(d, look.throat),
            f'<clipPath id="laugh"><path d="{d}"/></clipPath><g clip-path="url(#laugh)">',
            ellipse(0, 36, 27, 17, look.tongue),
            flat("M-50 -20H50V-2Q0 8 -50 -2Z", "#fff"),
            "</g>",
            stroke(d, 5.4, look.ink),
            stroke("M-53 -10C-52 -17 -47 -20 -41 -19M53 -10C52 -17 47 -20 41 -19", 4, look.ink),
        ]
    ) + "</g>"  # fmt: skip


def gape(look, size: float) -> str:  # noqa: ANN001
    """A round mouth, of surprise."""
    return f'<g transform="scale({size})">' + "".join(
        [
            ellipse(0, 4, 15, 19, look.throat),
            ellipse(0, 15, 9, 6, look.tongue),
            ellipse(0, 4, 15, 19, "none", f'stroke="{look.ink}" stroke-width="5"'),
        ]
    ) + "</g>"  # fmt: skip


def moved(markup: str, to: str) -> str:
    return f'<g transform="{to}">{markup}</g>' if markup else ""


def expression(f: Figure) -> tuple[str, str]:
    """The face it has all along: what the hair covers of it, and what goes over the hair."""
    module = importlib.import_module(f"cast.{f.id}")
    avatar: Avatar = module.AVATAR
    rest, signals = dict(avatar.rest), avatar.signals

    def both(signal: str) -> tuple[str, str]:
        s = signals[signal]
        return s.get("eye-left", rest["eye-left"]), s.get("eye-right", rest["eye-right"])

    if f.eyes == "wide":
        rest["eye-left"], rest["eye-right"] = both("01")
    elif f.eyes == "wink":
        rest["eye-left"], rest["eye-right"] = both("02")
    elif f.eyes == "shut":
        one = signals["02"]["eye-left"]
        rest["eye-left"] = one
        rest["eye-right"] = moved(one, f"matrix(-1 0 0 1 {2 * f.chin[0]} 0)")
    to = f"translate({f.mouth_at[0]} {f.mouth_at[1]})"
    if f.mouth == "grin":
        rest["mouth"] = signals["04"]["mouth"]
    elif f.mouth == "laugh":
        rest["mouth"] = moved(laugh(module.LOOK, f.smile), to)
    elif f.mouth == "gape":
        rest["mouth"] = moved(gape(module.LOOK, f.smile), to)
    rest["brow-left"] = moved(rest["brow-left"], f"translate(0 {-f.brows + f.brow * 0.12})")
    rest["brow-right"] = moved(rest["brow-right"], f"translate(0 {-f.brows - f.brow})")
    under = "".join(v for k, v in rest.items() if k not in avatar.over)
    over = "".join(v for k, v in rest.items() if k in avatar.over)
    return under, over


# --- The drawing ------------------------------------------------------------------------------------


def points(shape: Shape, low: float) -> str:
    """A path as absolute moves, lines and curves, without the pieces that are all under `low`."""

    def at(*run) -> str:  # noqa: ANN002
        return " ".join(str(round(v)) for p in run for v in (p.x, p.y))

    out = []
    for piece in shape.as_subpaths():
        d, ys = "", []
        for s in Shape(piece):
            if isinstance(s, Close):
                d += "Z"
                continue
            if isinstance(s, QuadraticBezier):
                a, b, c = s.start, s.control, s.end
                s = CubicBezier(a, a + (b - a) * (2 / 3), c + (b - c) * (2 / 3), c)
            if isinstance(s, CubicBezier):
                run = [s.control1, s.control2, s.end]
                d += f"C{at(*run)}"
            else:
                run = [s.end]
                d += f"{'M' if isinstance(s, Move) else 'L'}{at(*run)}"
            ys += [p.y for p in run]
        if ys and min(ys) <= low:
            out.append(d)
    return "".join(out)


def outline(el: ET.Element, to: Matrix) -> Shape | None:
    """Any shape as a path of curves, put where `to` says."""
    own = " ".join(f'{k}="{v}"' for k, v in el.attrib.items() if k in GEOMETRY)
    one = io.StringIO(f'<svg xmlns="http://www.w3.org/2000/svg"><{bare(el.tag)} {own}/></svg>')
    for found in SVG.parse(one, reify=False).elements():
        if hasattr(found, "segments"):
            path = Shape(found)
            path.approximate_arcs_with_cubics()
            return abs(path * to)
    return None


def bare(tag: str) -> str:
    return tag.split("}")[-1]


def plain(markup: str, place: Matrix, low: float, prefix: str) -> str:
    """The same drawing in the scene's units and made only of paths, without a transform: bending
    their points bends the drawing. Its clips and its gradients get ids of their own."""
    out: list[str] = []

    def own(value: str) -> str:
        return re.sub(r"url\(#([^)]+)\)", rf"url(#{prefix}\1)", value)

    def visit(el: ET.Element, to: Matrix, look: dict[str, str]) -> None:
        tag = bare(el.tag)
        if el.get("transform"):
            to = Matrix(el.get("transform")) * to
        look = look | {k: v for k, v in el.attrib.items() if k in PAINT}
        if tag == "title" or look.get("visibility") == "hidden":
            return
        if tag.endswith("Gradient"):
            stops = "".join(
                "<stop " + " ".join(f'{k}="{v}"' for k, v in s.attrib.items()) + "/>" for s in el
            )
            kept = " ".join(f'{k}="{v}"' for k, v in el.attrib.items() if k != "id")
            out.append(f'<{tag} id="{prefix}{el.get("id")}" {kept}>{stops}</{tag}>')
        elif tag in ("g", "svg", "defs", "clipPath"):
            clip = el.get("clip-path")
            if tag == "clipPath":
                out.append(f'<clipPath id="{prefix}{el.get("id")}">')
            elif clip:
                out.append(f'<g clip-path="{own(clip)}">')
            for child in el:
                visit(child, to, look)
            if tag == "clipPath" or clip:
                out.append(f"</{'clipPath' if tag == 'clipPath' else 'g'}>")
        elif (shape := outline(el, to)) and (d := points(shape, low)):
            if look.get("stroke", "none") == "none":
                look = {k: v for k, v in look.items() if not k.startswith("stroke")}
            else:
                scale = abs(to.a * to.d - to.b * to.c) ** 0.5
                look["stroke-width"] = f"{float(look.get('stroke-width', 1)) * scale:.0f}"
            paint = " ".join(f'{k}="{own(v)}"' for k, v in look.items())
            out.append(f'<path {paint} d="{d}"/>')

    visit(ET.fromstring(f"<svg>{markup}</svg>"), place, {})  # noqa: S314 (our own drawing)
    return "\n".join(out)


GEOMETRY = {"d", "x", "y", "width", "height", "rx", "ry", "cx", "cy", "r"}
PAINT = {"fill", "fill-rule", "stroke", "stroke-width", "stroke-linejoin", "stroke-linecap", "opacity", "visibility"}  # fmt: skip


def without_cards(f: Figure) -> tuple[str, str, re.Match[str]]:
    """The svg tag of its portrait, the body without the cards and with what they hid, and where
    the face goes."""
    avatar: Avatar = importlib.import_module(f"cast.{f.id}").AVATAR
    base = avatar.body or (BASES / f"{f.id}.svg").read_text()
    area = re.search(r'<path id="face-area"[^>]* d="([^"]+)"/>', base)
    assert area
    body = base[base.index(">") + 1 : base.rindex("</svg>")].replace(area[0], "")
    body = re.sub(r'<path id="(clothes-)?card(-edge)?"[^>]*>', "", body)
    at = body.index(f'<g id="{f.over}">') if f.over else len(body)
    return base[: base.index(">") + 1], body[:at] + f.patch() + body[at:], area


def portrait(f: Figure) -> str:
    """The whole of it, from back to front, in the portrait's units."""
    _, body, area = without_cards(f)
    under, over = expression(f)
    return "".join(
        [
            body,
            f'<clipPath id="face"><path d="{area[1]}"/></clipPath>',
            f'<g clip-path="url(#face)">{under}</g>{over}',
        ]
    )


TENTHS = 10


def figure(f: Figure, whole: str) -> str:
    """The layer of the avatar, and where the browser finds its head (`$lib/victory/figure.ts`)."""

    def at(x: float, y: float) -> tuple[float, float]:
        return (x - f.chin[0]) * f.size, 900 + (y - f.edge) * f.size

    x, y = at(0, 0)
    # In tenths of a unit, which are whole numbers: smaller to load, quicker for the browser to bend.
    ten = [v * TENTHS for v in (f.size, 0, 0, f.size, x, y)]
    drawing = plain(whole, Matrix(*ten), (900 + 60) * TENTHS, f"{f.id}-")
    fx, fy = at(*f.face[:2])
    _, chin = at(*f.chin)
    head = f"{fx:.0f} {fy:.0f} {f.face[2] * f.size:.0f} {chin:.0f} {chin + f.neck * f.size:.0f}"
    return (
        f'<g data-layer="character" data-head="{head}">'
        f'<g transform="scale({1 / TENTHS})">\n{drawing}\n</g></g>'
    )
