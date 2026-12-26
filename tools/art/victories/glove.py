"""The avatars' hands: white cartoon gloves, the same for all of them. A glove is made of thick
lines: all of them in ink, a bit thicker, and then all of them in white, so that they are one shape
with one outline."""

from cast.kit import n

from victories.kit import disc, put, stroke

WHITE, SHADE = "#fbfaf5", "#d3d5de"
LINE = 5
SIZE = 1.14
KINDS = ("ball", "open", "pinch", "one")

Finger = tuple[float, list[tuple[float, float]]]  # how thick, and where it goes by


def path(points: list[tuple[float, float]]) -> str:
    return "M" + "L".join(f"{n(x)} {n(y)}" for x, y in points)


def shape(ink: str, *fingers: Finger, palm: float = 0) -> str:
    """One white shape: the palm, if it has one, and its fingers."""
    out = []
    for grow, colour in ((LINE, ink), (0, WHITE)):
        if palm:
            out.append(disc(0, -32, palm + grow, colour))
        out += [stroke(path(way), thick + 2 * grow, colour) for thick, way in fingers]
    return "".join(out)


def glove(kind: str, ink: str) -> str:
    """The left hand of the image, the wrist at 0,0 and the fingers up (towards -y)."""
    knuckles: list[Finger] = [(25, [(-20, -46), (-19, -52)]), (26, [(0, -50), (0, -58)])]
    index: Finger = (25, [(19, -46), (18, -53)])
    seams = "M-9.5 -62V-50M10 -62V-50"
    thumb = shape(ink, (20, [(24, -18), (4, -27)]))
    if kind == "open":
        fingers: list[Finger] = [
            (25, [(-18, -42), (-34, -82)]),
            (26, [(-3, -46), (-7, -96)]),
            (25, [(14, -44), (22, -88)]),
            (24, [(16, -24), (48, -48)]),
        ]
        hand = shape(ink, *fingers, palm=31)
        # The three darts on the back of a cartoon's glove.
        hand += stroke("M-14 -40L-17 -50M-1 -40L-2 -52M12 -39L14 -49", 4, ink)
    elif kind == "one":
        # The index is at the edge, beside a thumb that is out: a finger alone in the middle of a
        # closed hand is another gesture.
        closed: list[Finger] = [(24, [(-21, -40), (-20, -47)]), (25, [(-3, -46), (-3, -54)])]
        up: Finger = (25, [(17, -42), (17, -92)])
        out: Finger = (23, [(16, -22), (50, -40)])
        hand = shape(ink, up, out, *closed, palm=31) + stroke("M-12 -58V-46M6.5 -58V-44", 4, ink)
    elif kind == "pinch":  # it holds something that comes out of it, under the thumb
        hand = shape(ink, *knuckles, index, palm=31) + stroke(seams, 4, ink)
        hand += shape(ink, (21, [(25, -18), (14, -52)]))
    else:
        hand = shape(ink, *knuckles, index, palm=31) + stroke(seams, 4, ink) + thumb
    low = stroke("M-22 -20C-12 -9 12 -9 22 -20", 7, SHADE) if kind == "open" else ""
    cuff = shape(ink, (19, [(-20, 0), (20, 0)])) + stroke("M-19 5H19", 5, SHADE)
    return put(0, 0, hand, low, cuff, size=SIZE)
