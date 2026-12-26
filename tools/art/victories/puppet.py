"""An avatar as a puppet: the head and the collar of its portrait, on a body with its arms down.

The portraits are one picture of colour layers (`assets/bases/<id>.svg`), with the hands holding
the cards in front. Here the head and the collar are cut out of it; the rest of the body and the arms are
drawn. The arms hang, and the window's edge (at about y 686) cuts them before the wrists: there are
no hands to draw. All of them come out in the same units, Tiburón's: the chin at 270, 408 and the
shoulders at 160 and 385, 499, so one pose fits all (`$lib/victory/puppet.ts`).

The cuts are in the units of the portrait seen at 660 by 660.
"""

# ruff: noqa: E501

import importlib
import re
from dataclasses import dataclass, field
from pathlib import Path

from cast.kit import Avatar, C, curve, ellipse, n

from victories.kit import flat, outlined, part, stroke

BASES = Path(__file__).resolve().parents[3] / "assets" / "bases"
LINE = 7


@dataclass(frozen=True)
class Sleeve:
    colour: str
    dark: str
    light: str
    cuff: str
    # How much of the arm it covers: all of it, or a short one over an arm that is a stick.
    short: bool = False
    wide: float = 40


@dataclass(frozen=True)
class Puppet:
    id: str
    chin: tuple[float, float]  # where the head ends, in the portrait
    size: float  # from the portrait to the puppet
    head: list[str]  # the cut of the head
    mouth: tuple[float, float]
    sleeve: Sleeve
    torso: str  # in the puppet's units, behind the arms
    collar: list[str] = field(default_factory=list)  # the cut of the collar
    front: str = ""  # over the collar, in the puppet's units
    smile: float = 1  # how big its new mouths are
    neck: str = ""
    on_head: str = ""  # a part that goes with the head


def subpaths(d: str, keep: tuple[float, float, float, float]) -> str:
    """Only what of the path is near the cut: the rest of the portrait would be dead weight."""
    left, top, right, low = keep
    out = []
    for piece in re.findall(r"M[^M]*", d):
        v = [float(x) for x in re.findall(r"-?\d*\.?\d+", piece)]
        if re.search("[a-zHVAQST]", piece):  # not only absolute lines and curves
            out.append(piece)
            continue
        xs, ys = v[0::2], v[1::2]
        if max(xs) >= left and min(xs) <= right and max(ys) >= top and min(ys) <= low:
            out.append(piece)
    return "".join(out)


def cut_box(shapes: list[str]) -> tuple[float, float, float, float]:
    xs, ys = [], []
    for s in shapes:
        if s.startswith("<circle"):
            x, y, r = (float(v) for v in re.findall(r'="(-?[\d.]+)"', s))
            xs += [x - r, x + r]
            ys += [y - r, y + r]
        else:
            v = [float(x) for x in re.findall(r"-?\d*\.?\d+", s)]
            xs += v[0::2]
            ys += v[1::2]
    return min(xs), min(ys), max(xs), max(ys)


def ring(x: float, y: float, r: float) -> str:
    return f'<circle cx="{x}" cy="{y}" r="{r}"/>'


def area(*points: tuple[float, float]) -> str:
    return '<path d="M' + "L".join(f"{x} {y}" for x, y in points) + 'Z"/>'


def limb(length: float, start: float, end: float) -> str:
    """Along x from 0 to `length`, round at 0 and as wide as they say."""
    return curve([(-start * 0.9, 0), (-start * 0.55, -start * 0.8), (length * 0.2, -start * 1.02), (length * 0.7, -(start + end) / 2 - 1),
                  (length, -end, C), (length, end, C), (length * 0.7, (start + end) / 2 + 1), (length * 0.2, start * 1.02),
                  (-start * 0.55, start * 0.8)])  # fmt: skip


def bare(sleeve: str, ink: str) -> list[str]:
    """Both arms of somebody with short sleeves: a stick that comes out of each."""
    stick = stroke("M0 0H150", 13, ink)
    return [
        part(f"{bone}-{side}", drawing)
        for side in ("left", "right")
        for bone, drawing in (("forearm", stick), ("sleeve", sleeve))
    ]


def arms(s: Sleeve, ink: str) -> list[str]:
    """Both arms, from two bones drawn along x that `$lib/victory/puppet.ts` hangs from the
    shoulders. The line of both bones goes first and their colours over it, so that the elbow is
    only a bend of one long sleeve."""
    w = s.wide
    if s.short:
        fold = f"M20 {n(-w * 0.5)}C34 {n(-w * 0.4)} 44 {n(-w * 0.4)} 56 {n(-w * 0.56)}"
        shade = [
            (0, w * 0.3, C),
            (50, w * 0.42),
            (88, w * 0.3, C),
            (88, w * 0.9, C),
            (30, w * 0.94),
            (-8, w * 0.8, C),
        ]
        return bare(
            stroke("M40 0H140", 13, ink)
            + outlined(limb(92, w, w * 0.98), s.colour, LINE, ink)
            + flat(curve(shade), s.dark)
            + outlined(f"M78 {n(-w * 1.02)}H94V{n(w * 1.02)}H78Z", s.cuff, LINE - 1, ink)
            + stroke(fold, 3.4, ink),
            ink,
        )
    low = w * 0.92
    upper, lower = limb(140, w, low), limb(150, low, w * 0.8)
    joint = ellipse(140, 0, low, low, s.colour)
    dark = [
        (-8, w * 0.42, C),
        (60, w * 0.52),
        (140, w * 0.4, C),
        (140, w * 0.8, C),
        (60, w * 0.9),
        (-10, w * 0.76, C),
    ]
    light = [(-6, -w * 0.7, C), (50, -w * 0.84), (120, -w * 0.78, C), (60, -w * 0.62)]
    out = []
    for side in ("left", "right"):
        out += [
            part(f"forearm-{side}", outlined(lower, ink, LINE, ink)),
            part(f"sleeve-{side}", outlined(upper, s.colour, LINE, ink), joint),
            part(
                f"forearm-{side}",
                flat(lower, s.colour),
                flat(
                    curve(
                        [
                            (0, low * 0.42, C),
                            (150, low * 0.36, C),
                            (150, low * 0.8, C),
                            (0, low * 0.86, C),
                        ]
                    ),
                    s.dark,
                ),
            ),
            part(f"sleeve-{side}", flat(curve(dark), s.dark), flat(curve(light), s.light)),
        ]
    return out  # fmt: skip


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


def draw(p: Puppet) -> str:
    module = importlib.import_module(f"cast.{p.id}")
    avatar: Avatar = module.AVATAR
    look = module.LOOK
    base = (BASES / f"{p.id}.svg").read_text()
    x0, y0, side, _ = (
        float(v)
        for v in re.search(r'viewBox="([^"]+)"', base)[1].split()  # type: ignore[index]
    )
    zoom = side / 660
    face_area = re.search(r'<path id="face-area"[^>]* d="([^"]+)"/>', base)
    assert face_area
    inner = base[base.index(">") + 1 : base.rindex("</svg>")].replace(face_area[0], "").strip()

    def cut(name: str, shapes: list[str]) -> str:
        left, top, right, low = cut_box(shapes)
        keep = (left * zoom + x0, top * zoom + y0, right * zoom + x0, low * zoom + y0)
        some = re.sub(
            r'(<path[^>]* d=")([^"]+)("[^>]*>)',
            lambda m: m[1] + d + m[3] if (d := subpaths(m[2], keep)) else "",
            inner,
        )
        to = f"translate({n(x0)} {n(y0)}) scale({zoom:.4f})"
        return (
            f'<clipPath id="{name}"><g/>{"".join(s.replace("/>", f" transform={chr(34)}{to}{chr(34)}/>") for s in shapes)}</clipPath>'.replace("<g/>", "")
            + f'<g clip-path="url(#{name})">{some}</g>'
        )  # fmt: skip

    k = p.size / zoom
    cx, cy = p.chin
    # From the drawing to the puppet.
    place = (
        f"translate({n(270 - (cx * zoom + x0) * k)} {n(408 - (cy * zoom + y0) * k)}) scale({k:.4f})"
    )

    def placed(*inside: str) -> str:
        return f'<g transform="{place}">' + "\n".join(inside) + "</g>"

    rest, senas = avatar.rest, avatar.senas
    middle = cx * zoom + x0

    def faced(name: str, *inside: str, hidden: bool = False) -> str:
        """Two eyes of the face have the same ids inside: here each has its own."""
        markup = "\n".join(inside)
        for own in set(re.findall(r' id="([^"]+)"', markup)):
            markup = re.sub(rf'(id="|#){own}(?=["\)])', rf"\g<1>{own}-{name}", markup)
        return part(name, markup, hidden=hidden)

    def other(drawing: str) -> str:
        return f'<g transform="matrix(-1 0 0 1 {n(2 * middle)} 0)">{drawing}</g>'

    def lowered(drawing: str) -> str:
        """Upside down, a little under the middle of the eye."""
        first = re.search(r"M-?[\d.]+ (-?[\d.]+)", drawing)
        assert first
        return f'<g transform="matrix(1 0 0 -1 0 {n(2 * float(first[1]))})">{drawing}</g>'

    def both(sena: str) -> tuple[str, str]:
        s = senas[sena]
        return s.get("eye-left", rest["eye-left"]), s.get("eye-right", rest["eye-right"])

    mx, my = p.mouth[0] * zoom + x0, p.mouth[1] * zoom + y0

    def new_mouth(drawing: str) -> str:
        return f'<g transform="translate({n(mx)} {n(my)})">{drawing}</g>'

    known = {"eye-left", "eye-right", "brow-left", "brow-right", "mouth", "wrinkles"}
    before = [v for name, v in rest.items() if name not in known and name != "blush" and v]
    size = p.smile / k
    brows = [part("brow-left", rest["brow-left"]), part("brow-right", rest["brow-right"])]
    free = "brow-left" in avatar.over  # over the hat, or under the hair
    glasses = "glasses" in avatar.over
    face = [
        rest.get("blush", ""),
        *[v for v in before if v not in (rest.get("glasses"), rest.get("nose"))],
        faced("eyes-open", rest["eye-left"], rest["eye-right"]),
        faced("eyes-wide", *both("01"), hidden=True),
        faced("eyes-shut", senas["02"]["eye-left"], other(senas["02"]["eye-left"]), hidden=True),
        faced("eyes-wink", *both("02"), hidden=True),
        rest.get("nose", ""),
        *([] if free else brows),
        faced("mouth-rest", rest["mouth"]),
        faced("mouth-grin", senas["04"]["mouth"], hidden=True),
        faced("mouth-laugh", new_mouth(laugh(look, size)), hidden=True),
        faced("mouth-gape", new_mouth(gape(look, size)), hidden=True),
    ]
    head = part(
        "head",
        placed(
            cut("head-cut", p.head),
            f'<clipPath id="face-area"><path d="{face_area[1]}"/></clipPath>',
            f'<g clip-path="url(#face-area)">{part("face", *face)}</g>',
            part("face", *(brows if free else []), rest["glasses"] if glasses else ""),
        ),
        p.on_head,
    )
    whole = "\n".join(
        [
            p.neck or stroke("M270 380V480", 17, look.ink),
            part("torso", p.torso),
            *arms(p.sleeve, look.ink),
            placed(cut("collar-cut", p.collar)) if p.collar else "",
            p.front,
            head,
        ]
    )
    return named(whole, f"{p.id}-")


def named(markup: str, prefix: str) -> str:
    """Ids of its own, away from any other avatar's in the page; the ones nobody uses go."""
    used = set(re.findall(r"url\(#([^)]+)\)", markup)) | set(re.findall(r'href="#([^"]+)"', markup))

    def rename(m: re.Match) -> str:
        return f' id="{prefix}{m[1]}"' if m[1] in used else ""

    markup = re.sub(r' id="([^"]*)"', rename, markup)
    markup = re.sub(r"url\(#([^)]+)\)", lambda m: f"url(#{prefix}{m[1]})", markup)
    return re.sub(r'href="#([^"]+)"', lambda m: f'href="#{prefix}{m[1]}"', markup)
