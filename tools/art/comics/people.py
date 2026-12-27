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
    "novato": Who("novato", (256, 388), (254, 322), 0.95),
    "novata": Who("novata", (256, 388), (254, 322), 0.95),
    "roca": _roca(),
}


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


def person(
    id: str, x: float, y: float, size: float, *,
    eyes: str = "rest", mouth: str = "rest", brows: float = 0, turn: float = 0, flip: bool = False,
) -> str:  # fmt: skip
    """An avatar with its chin at x, y."""
    global _seen
    _seen += 1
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
    # Two people in one drawing have parts of the same name.
    own = f"p{_seen}-"
    drawing = re.sub(r'\bid="', f'id="{own}', drawing)
    drawing = re.sub(r"url\(#", f"url(#{own}", drawing)
    drawing = re.sub(r'href="#', f'href="#{own}', drawing)
    spin = f" rotate({n(turn)})" if turn else ""
    side = -size if flip else size
    return (
        f'<g transform="translate({n(x)} {n(y)}){spin} scale({side} {size})'
        f' translate({-who.chin[0]} {-who.chin[1]})">{drawing}</g>'
    )
