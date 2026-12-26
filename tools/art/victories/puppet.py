"""An avatar as a puppet: the head and the collar of its portrait, on a body with loose arms.

The portraits are one picture of colour layers (`assets/bases/<id>.svg`), with the hands holding
the cards in front. Here the head and the collar are cut out of it; the rest of the body, the arms
and the hands are drawn. All of them come out in the same units, Tiburón's: the chin at 270, 408 and
the shoulders at 160 and 385, 499, so one pose fits all (`$lib/victory/puppet.ts`).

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
SHOULDERS = {"left": (160, 499), "right": (385, 499)}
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
    hat: list[str] = field(default_factory=list)  # a cut that comes off: behind the head
    under: str = ""  # behind the cut of the head, in the portrait's units
    lining: str = ""  # the hat from below, over where the face was, in the portrait's units
    rim: str = ""  # over the cut of the head, in the portrait's units
    smile: float = 1  # how big its new mouths are
    props: dict[str, str] = field(default_factory=dict)  # in a hand, by side
    moving: tuple[str, ...] = ()  # parts of the face that a scene moves on their own
    neck: str = ""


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


def hand(kind: str, skin: str, shade: str, ink: str) -> str:
    """The left hand of the image, the wrist at 0,0 and the fingers up (towards -y)."""
    line = 5.6
    palm = ellipse(0, -24, 32, 30, skin, f'stroke="{ink}" stroke-width="{line}"')
    inside = ellipse(0, -24, 29.2, 27.2, skin)
    low = flat(
        curve([(-27, -18, C), (-20, -4), (0, 2.6), (20, -4), (27, -18, C), (14, -8), (-10, -8)]),
        shade,
    )
    if kind == "ball":
        return "\n".join(
            [palm, low, stroke("M-4 -46C6 -46 14 -42 18 -36M-2 -34C8 -35 16 -31 19 -25", 3.4, ink)]
        )
    if kind == "one":  # the index up, the others closed under the thumb
        finger = outlined("M-14 -40V-88A11.5 11.5 0 0 1 9 -88V-40", skin, line, ink)
        thumb = outlined(
            "M-16 -14C-6 -24 10 -26 20 -20C26 -15 22 -5 14 -6C4 -8 -4 -6 -10 -2", skin, 4, ink
        )
        folds = stroke("M12 -50C20 -46 24 -40 24 -34M20 -43C25 -38 28 -32 27 -26", 3.4, ink)
        return "\n".join([palm, finger, inside, low, folds, thumb])
    if kind == "pinch":  # finger and thumb together
        tips = outlined(
            "M-20 -36C-20 -56 -8 -70 4 -72C14 -72 14 -62 8 -58C2 -54 0 -46 2 -40", skin, line, ink
        )
        thumb = outlined(
            "M18 -38C26 -50 22 -64 12 -70C4 -74 -2 -66 2 -60C6 -54 4 -46 0 -40", skin, line, ink
        )
        return "\n".join(
            [palm, thumb, tips, inside, low, stroke("M-6 -34C-2 -42 4 -44 10 -40", 3.4, ink)]
        )
    mitten = [(-20, -2), (-30, -22), (-30, -48), (-20, -72), (-4, -80), (12, -74), (21, -54), (24, -44, C),
              (34, -56), (46, -58), (48, -46), (38, -28), (24, -8), (4, 4)]  # fmt: skip
    return "\n".join(
        [outlined(curve(mitten), skin, line, ink), stroke("M-12 -74V-52M4 -75V-53", 3.6, ink)]
    )


def limb(length: float, start: float, end: float) -> str:
    """Along x from 0 to `length`, round at 0 and as wide as they say."""
    return curve([(-start * 0.9, 0), (-start * 0.55, -start * 0.8), (length * 0.2, -start * 1.02), (length * 0.7, -(start + end) / 2 - 1),
                  (length, -end, C), (length, end, C), (length * 0.7, (start + end) / 2 + 1), (length * 0.2, start * 1.02),
                  (-start * 0.55, start * 0.8)])  # fmt: skip


def upper(s: Sleeve, ink: str) -> str:
    if s.short:
        w = s.wide
        body = limb(92, w, w * 0.98)
        return "\n".join(
            [
                stroke("M40 0H140", 13, ink),
                outlined(body, s.colour, LINE, ink),
                flat(
                    curve(
                        [
                            (0, w * 0.3, C),
                            (50, w * 0.42),
                            (88, w * 0.3, C),
                            (88, w * 0.9, C),
                            (30, w * 0.94),
                            (-8, w * 0.8, C),
                        ]
                    ),
                    s.dark,
                ),
                outlined(f"M78 {n(-w * 1.02)}H94V{n(w * 1.02)}H78Z", s.cuff, LINE - 1, ink),
                stroke(
                    f"M20 {n(-w * 0.5)}C34 {n(-w * 0.4)} 44 {n(-w * 0.4)} 56 {n(-w * 0.56)}",
                    3.4,
                    ink,
                ),
            ]
        )
    w = s.wide
    return "\n".join(
        [
            outlined(limb(146, w, w * 0.92), s.colour, LINE, ink),
            flat(curve([(-8, w * 0.42, C), (60, w * 0.52), (142, w * 0.34, C), (142, w * 0.82, C), (60, w * 0.92), (-10, w * 0.76, C)]), s.dark),
            flat(curve([(-6, -w * 0.7, C), (50, -w * 0.84), (120, -w * 0.78, C), (60, -w * 0.62)]), s.light),
            ellipse(146, 0, w * 0.9, w * 0.92, s.colour, f'stroke="{ink}" stroke-width="{LINE}"'),
        ]
    )  # fmt: skip


def lower(s: Sleeve, ink: str) -> str:
    if s.short:
        return stroke("M0 0H140", 13, ink)
    w = s.wide * 0.92
    return "\n".join(
        [
            outlined(limb(112, w, w * 0.74), s.colour, LINE, ink),
            ellipse(0, 0, w * 0.88, w * 0.9, s.colour),
            flat(curve([(0, w * 0.5, C), (60, w * 0.46), (110, w * 0.3, C), (110, w * 0.66, C), (56, w * 0.82), (4, w * 0.84, C)]), s.dark),
            stroke(f"M6 {n(-w * 0.62)}C16 {n(-w * 0.36)} 18 {n(-w * 0.1)} 12 {n(w * 0.14)}M28 {n(-w * 0.72)}C34 {n(-w * 0.5)} 34 {n(-w * 0.36)} 32 {n(-w * 0.2)}", 3.6, ink),
            outlined(curve([(106, -w * 0.82, C), (124, -w * 0.84), (134, -w * 0.7, C), (137, 0), (134, w * 0.7, C), (124, w * 0.84), (106, w * 0.82, C), (110, 0)]), s.cuff, LINE - 1, ink),
        ]
    )  # fmt: skip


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

    def cut(name: str, shapes: list[str], lining: str = "") -> str:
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
            + f'<g clip-path="url(#{name})">{some}<g transform="{to}">{lining}</g></g>'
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
    before = [
        v
        for name, v in rest.items()
        if name not in known and name != "blush" and name not in p.moving and v
    ]
    after = [part(name, rest[name]) for name in p.moving]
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
        # The same line the other way round is an eye that only closes.
        faced(
            "eyes-blink",
            lowered(senas["02"]["eye-left"]),
            other(lowered(senas["02"]["eye-left"])),
            hidden=True,
        ),
        faced("eyes-wink", *both("02"), hidden=True),
        faced("eyes-narrow", *both("12"), hidden=True),
        rest.get("nose", ""),
        *([] if free else brows),
        faced("mouth-rest", rest["mouth"]),
        faced("mouth-grin", senas["04"]["mouth"], hidden=True),
        faced("mouth-open", senas["07"]["mouth"], hidden=True),
        faced("mouth-bite", senas["05"]["mouth"], hidden=True),
        faced("mouth-laugh", new_mouth(laugh(look, size)), hidden=True),
        faced("mouth-gape", new_mouth(gape(look, size)), hidden=True),
        *after,
    ]
    head = part(
        "head",
        *([part("hat", placed(cut("hat-cut", p.hat, p.lining)))] if p.hat else []),
        placed(
            p.under,
            cut("head-cut", p.head, p.rim),
            f'<clipPath id="face-area"><path d="{face_area[1]}"/></clipPath>',
            f'<g clip-path="url(#face-area)">{part("face", *face)}</g>',
            part("face", *(brows if free else []), rest["glasses"] if glasses else ""),
        ),
        part("on-head", p.props.get("head", "")),
    )
    arms = {}
    for s in ("left", "right"):
        flip = ("", "") if s == "left" else ('<g transform="scale(1 -1)">', "</g>")
        arms[s] = {
            "sleeve": part(f"sleeve-{s}", flip[0] + upper(p.sleeve, look.ink) + flip[1]),
            "fore": "\n".join(
                [
                    part(f"forearm-{s}", flip[0] + lower(p.sleeve, look.ink) + flip[1]),
                    part(f"prop-{s}", p.props.get(s, "")),
                    part(
                        f"hand-{s}",
                        *(
                            part(f"{kind}-{s}", hand(kind, look.skin, look.shade, look.ink), hidden=kind != "ball")
                            for kind in ("ball", "open", "pinch", "one")
                        ),
                    ),
                    part(f"held-{s}", p.props.get(f"{s}-over", "")),
                ]
            ),
        }  # fmt: skip
    whole = "\n".join(
        [
            p.neck or stroke("M270 380V480", 17, look.ink),
            part("torso", p.torso),
            arms["left"]["sleeve"],
            arms["right"]["sleeve"],
            placed(cut("collar-cut", p.collar)) if p.collar else "",
            p.front,
            head,
            arms["right"]["fore"],
            arms["left"]["fore"],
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
