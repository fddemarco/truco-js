"""The page that opens each league: everyone who is waiting there, each in a slice of the page."""

from comics.kit import INK, Draw, dots, poly, rect, stroke
from comics.people import other

W, H = 860, 1560


def faces(rows: list[list[tuple[str, str, str]]], lean: float = 46, size: float = 0.9) -> Draw:
    """Rows of (avatar, its look, the colour behind), cut by slanted lines."""

    def draw(hero: str) -> str:
        del hero
        out = []
        tall = H / len(rows)
        for r, row in enumerate(rows):
            wide = W / len(row)
            # The lines between rows go up to the right, and then up to the left.
            up = lean if r % 2 else -lean
            down = -up
            top = (r * tall - up / 2, r * tall + up / 2) if r else (-20, -20)
            low = (r + 1) * tall
            bottom = (low - down / 2, low + down / 2) if r < len(rows) - 1 else (H + 20, H + 20)
            for i, (id, look, colour) in enumerate(row):
                name = f"slice-{r}-{i}"
                tilt = 26 if len(row) > 1 else 0

                def edge(k: int, at: tuple[float, float], side: float, wide: float = wide) -> tuple:
                    x = k * wide + (side if 0 < k < len(row) else (-20 if k == 0 else 20))  # noqa: B023
                    return x, at[0] + (at[1] - at[0]) * x / W

                shape = poly(
                    [edge(i, top, tilt), edge(i + 1, top, tilt), edge(i + 1, bottom, -tilt), edge(i, bottom, -tilt)]  # noqa: E501
                )  # fmt: skip
                out.append(
                    f'<clipPath id="{name}"><path d="{shape}"/></clipPath>'
                    + f'<g clip-path="url(#{name})">'
                    + rect(i * wide - 60, r * tall - 60, wide + 120, tall + 120, colour)
                    + dots(
                        f"{name}-dots", i * wide - 60, r * tall, wide + 120, tall + 40,
                        "rgba(0,0,0,0.16)", 18, (0.4, 7),
                    )
                    + other(
                        id, (i + 0.5) * wide, (r + 0.7) * tall, n_size(tall, wide, size), look
                    )
                    + "</g>"
                    + stroke(shape, 9, INK)
                )  # fmt: skip
        return "".join(out)

    return draw


def n_size(tall: float, wide: float, size: float) -> float:
    return size * min(tall / 520, wide / 430)
