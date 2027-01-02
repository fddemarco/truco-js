"""What Rookie and Novice wear: a hat and a scarf, and in the story each tier changes one thing."""

# ruff: noqa: E501
from collections.abc import Callable
from dataclasses import replace

from cast import wardrobe as w
from cast.kit import Avatar, Look

CLUB = ("#d8434e", "#fff4e2")  # the scarf's colours
BLACK = ("#34313d", "#211e28", "#565263")
LENS = ("#2b2a3a", "#6d7396")


def wear(
    plain: Avatar, dressed: Callable[..., str], hoodie: dict[str, str], look: Look,
    cap: tuple[str, str, str], frame: str,
) -> list[Avatar]:  # fmt: skip
    """The avatar as it always is, and after each tier of the story is won. `dressed` takes the
    clothes and, once there is one, the cap instead of the avatar's own hat."""
    ink = look.ink
    plain_hoodie = w.clothes("rookie", w.UNDER_ROOKIE, hoodie)
    scarf = plain_hoodie + "\n" + w.puffy_scarf(CLUB, ("#7c1d3a", "#7c1d3a"), ink)
    sweater = w.puffy_jersey(BLACK, BLACK, (look.skin, look.shade), ink)
    badge = w.puffy_cap(cap, ink, w.match_badge(ink))
    glasses = w.puffy_cap(cap, ink, w.raised_glasses(frame, LENS, ink))
    outfits = {
        "neighborhood": dressed(scarf, badge),
        "provincial": dressed(plain_hoodie, badge),
        "national": dressed(plain_hoodie, glasses),
        "world": dressed(sweater, glasses),
    }
    return [
        replace(plain, body=dressed(scarf)),
        *(
            replace(plain, id=f"{plain.id}_{tier}", name=f"{plain.name} ({tier})", body=body)
            for tier, body in outfits.items()
        ),
    ]
