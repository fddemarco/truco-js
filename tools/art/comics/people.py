"""The cast in a comic: their portraits, with the face that the drawing needs.

The faces are the ones of the señas (`cast/kit.py`) and the laugh of the victory scenes, so a
character is the same one as at the table.
"""

# ruff: noqa: E501

import importlib
import re
from dataclasses import dataclass, field

from cast.kit import Avatar, Look, move
from victories.figure import BASES, gape, laugh
from victories.kit import n

FACE_AREA = re.compile(r'<path id="face-area"[^>]* d="([^"]+)"/>')


@dataclass(frozen=True)
class Who:
    """Where the face of a family of avatars is, in the portrait's units."""

    module: str
    chin: tuple[float, float]
    mouth: tuple[float, float]  # the middle of an open mouth
    size: float = 1  # and how big it is
    axis: float = 256
    raised: dict[str, str] = field(default_factory=dict)  # what moves out of an open mouth's way


def _roca() -> Who:
    from cast import roca

    raised = {"moustache": move(roca.MOUSTACHE, 0, -22, 0, roca.ABOUT)}
    return Who("roca", (264, 403), (266, 346), 0.92, 262.5, raised)


PEOPLE = {
    "roca_campeon": Who("roca_campeon", (262.5, 390), (262, 324), 0.95, 262.5),
    "novato": Who("novato", (256, 388), (254, 322), 0.95),
    "novata": Who("novata", (256, 388), (254, 322), 0.95),
    "roca": _roca(),
}


# Everyone else comes as they were drawn for the table: the chin, and how big a unit of theirs is.
CHINS = {
    "escribana": (262, 402, 1), "calculadora": (262, 402, 1), "cantera": (262, 390, 1),
    "barracuda": (272, 409, 1), "tiburon": (272, 409, 1),
    "chispita": (256, 402, 1), "maniaca": (256, 402, 1), "timbera": (256, 402, 1),
    "payador": (254, 388, 1), "fanfarron": (254, 388, 1),
    "promesera": (512, 654, 0.7), "cabulera": (512, 654, 0.7),
    "sombra": (512, 650, 0.7), "penumbra": (512, 650, 0.7),
    "cazadora": (512, 576, 0.7), "baqueano": (512, 576, 0.7), "cometa": (512, 576, 0.7),
    "voltio": (512, 566, 0.7), "chispa": (512, 566, 0.7),
}  # fmt: skip
SENAS = {
    "rest": "portrait",
    "wide": "sena_01",
    "wink": "sena_02",
    "grin": "sena_04",
    "open": "sena_07",
    "narrow": "sena_12",
}
DRAWN = BASES.parent / "avatars"


def cast(id: str) -> tuple[Avatar, Look, Who]:
    who = PEOPLE[id.split("_")[0] if id != "roca_campeon" else id]
    module = importlib.import_module(f"cast.{who.module}")
    avatars: list[Avatar] = getattr(module, "AVATARS", None) or [module.AVATAR]
    return next(a for a in avatars if a.id == id), module.LOOK, who


def face(id: str, eyes: str, mouth: str, brows: float) -> tuple[str, str]:
    """Eyes: rest, wide, narrow, shut or wink. Mouth: rest, grin, tight, laugh or gape."""
    avatar, look, who = cast(id)
    parts, senas = dict(avatar.rest), avatar.senas
    if eyes in ("wide", "narrow"):
        sena = senas["01" if eyes == "wide" else "12"]
        parts |= {k: sena[k] for k in ("eye-left", "eye-right", "brow-left", "brow-right")}
    elif eyes in ("shut", "wink"):
        shut = senas["02"]["eye-left"]
        parts["eye-left"] = shut
        if eyes == "shut":
            parts["eye-right"] = f'<g transform="matrix(-1 0 0 1 {2 * who.axis} 0)">{shut}</g>'
    if mouth == "grin":
        parts |= {k: v for k, v in senas["04"].items() if k in ("mouth", "moustache", "chin")}
    elif mouth == "tight":
        parts["mouth"] = senas["12"]["mouth"]
    elif mouth in ("laugh", "gape"):
        drawn = (laugh if mouth == "laugh" else gape)(look, who.size)
        parts["mouth"] = f'<g transform="translate({who.mouth[0]} {who.mouth[1]})">{drawn}</g>'
        parts |= who.raised | ({"chin": ""} if "chin" in parts else {})
    if brows:
        for side in ("brow-left", "brow-right"):
            parts[side] = move(parts[side], 0, -brows)
    return (
        "".join(v for k, v in parts.items() if k not in avatar.over),
        "".join(v for k, v in parts.items() if k in avatar.over),
    )


_seen = 0


def _own(drawing: str) -> str:
    """Two people in one drawing have parts of the same name: each gets names of its own."""
    global _seen
    _seen += 1
    own = f"p{_seen}-"
    drawing = re.sub(r'\bid="', f'id="{own}', drawing)
    drawing = re.sub(r"url\(#", f"url(#{own}", drawing)
    return re.sub(r'href="#', f'href="#{own}', drawing)


def _stand(
    drawing: str, chin: tuple[float, float], x: float, y: float, size: float, turn: float, flip: bool
) -> str:  # fmt: skip
    spin = f" rotate({n(turn)})" if turn else ""
    side = -size if flip else size
    return (
        f'<g transform="translate({n(x)} {n(y)}){spin} scale({side} {size})'
        f' translate({-chin[0]} {-chin[1]})">{_own(drawing)}</g>'
    )


def person(
    id: str, x: float, y: float, size: float, *,
    eyes: str = "rest", mouth: str = "rest", brows: float = 0, turn: float = 0, flip: bool = False,
) -> str:  # fmt: skip
    """An avatar with its chin at x, y, and the face of `face()`."""
    avatar, _, who = cast(id)
    body = avatar.body or (BASES / f"{avatar.id}.svg").read_text()
    area = FACE_AREA.search(body)
    assert area
    inner = body[body.index(">") + 1 : body.rindex("</svg>")].replace(area[0], "")
    under, over = face(id, eyes, mouth, brows)
    drawing = (
        f'<clipPath id="face-area"><path d="{area[1]}"/></clipPath>{inner}'
        f'<g clip-path="url(#face-area)">{under}</g>{over}'
    )
    return _stand(drawing, who.chin, x, y, size, turn, flip)


def other(
    id: str, x: float, y: float, size: float, look: str = "rest", *, turn: float = 0, flip: bool = False
) -> str:  # fmt: skip
    """Anyone, with a face of the table: rest, wide, wink, grin, open or narrow."""
    drawing = (DRAWN / id / f"{SENAS[look]}.svg").read_text()
    drawing = re.sub(
        r"<title>.*?</title>",
        "",
        drawing[drawing.index(">") + 1 : drawing.rindex("</svg>")],
    )
    cx, cy, unit = CHINS[id.removesuffix("_mundial")]
    return _stand(drawing, (cx, cy), x, y, size * unit, turn, flip)
