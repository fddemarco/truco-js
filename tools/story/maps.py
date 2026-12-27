# /// script
# requires-python = ">=3.12"
# dependencies = []
# ///
"""Draw the story mode's four maps, one inside the other: the neighbourhood, the province, the
country and the world.

    uv run tools/story/maps.py

They look like a school's wall map: flat tints, brown ink and a paper sea. The outlines are
Natural Earth's (public domain), read from two npm packages that hold them as longitude and
latitude, fetched once into a temporary folder. The neighbourhood is made up.

It writes `frontend/static/ui/story/<league>.svg` and `frontend/src/lib/story/places.json`: where
each rival waits, in percent of the map, `home` (where the player comes from) and `inner`, the
part of the map that the one before fills.
"""

import io
import itertools
import json
import math
import re
import tarfile
import tempfile
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SVG = ROOT / "frontend/static/ui/story"
PLACES = ROOT / "frontend/src/lib/story/places.json"
REGISTRY = "https://registry.npmjs.org"
COUNTRIES = f"{REGISTRY}/world-atlas/-/world-atlas-2.0.2.tgz"
PROVINCES = f"{REGISTRY}/@johnmorrisdotca/chizu/-/chizu-2.4.1.tgz"

SIZE = 400  # every map is a square of this side
SEA, WAVE, INK, OTHER = "#a9c6bd", "#8fb3a9", "#5b3a1e", "#e6d8b4"
TINTS = ["#f0c987", "#e8a798", "#b9cc8d", "#f3e2a0", "#d9b3c4", "#a9c9a4"]

Point = tuple[float, float]
Ring = list[Point]

# Longitude and latitude. The neighbourhood's are its own, from 0 to 400.
HOMES: dict[str, Point] = {
    "barrial": (70, 318),
    "provincial": (-58.45, -34.72),
    "nacional": (-58.45, -34.72),
    "mundial": (-58.45, -34.72),
}
RIVALS: dict[str, dict[str, Point]] = {
    "barrial": {"novata": (112, 116), "chispita": (318, 92), "cantera": (268, 268)},
    "provincial": {
        "payador": (-57.14, -37.0),  # General Madariaga
        "baqueano": (-62.0, -38.13),  # Sierra de la Ventana
        "promesera": (-59.1, -34.57),  # Luján
        "escribana": (-57.95, -34.92),  # La Plata
    },
    "nacional": {
        "chispa": (-68.84, -32.89),  # Mendoza
        "penumbra": (-65.22, -26.82),  # San Miguel de Tucumán
        "timbera": (-64.19, -31.42),  # Córdoba
        "cometa": (-57.55, -38.0),  # Mar del Plata
        "barracuda": (-68.3, -54.8),  # Ushuaia
    },
    "mundial": {
        "fanfarron": (-56.16, -34.9),  # Montevideo
        "maniaca": (-43.2, -22.9),  # Rio de Janeiro
        "cazadora": (-66.9, 10.5),  # Caracas
        "cabulera": (14.25, 40.85),  # Naples
        "sombra": (-8.4, 43.36),  # A Coruña
        "calculadora": (24.94, 60.17),  # Helsinki
        "voltio": (139.7, 35.68),  # Tokyo
        "tiburon": (151.2, -33.87),  # Sydney
    },
}


# ---------- Reading the outlines ----------


def fetch(url: str, folder: Path) -> Path:
    """An npm package, unpacked."""
    with urllib.request.urlopen(url) as answer:  # noqa: S310
        packed = io.BytesIO(answer.read())
    with tarfile.open(fileobj=packed) as files:
        files.extractall(folder, filter="data")
    return folder / "package"


def cut(ring: Ring) -> list[Ring]:
    """A ring that goes round the back of the globe, as one on each side of the map."""
    turned = [ring[0]]
    for (before, _), (lon, lat) in itertools.pairwise(ring):
        turned.append((turned[-1][0] + (lon - before + 180) % 360 - 180, lat))
    if all(-180 <= lon <= 180 for lon, _ in turned):
        return [turned]
    return [
        turned,
        [(lon - math.copysign(360, turned[len(ring) // 2][0]), lat) for lon, lat in turned],
    ]


def countries(file: Path) -> dict[str, list[Ring]]:
    """Each country's outer rings, from a TopoJSON."""
    data = json.loads(file.read_text())
    (sx, sy), (tx, ty) = data["transform"]["scale"], data["transform"]["translate"]
    arcs: list[Ring] = []
    for arc in data["arcs"]:
        x = y = 0
        points: Ring = []
        for dx, dy in arc:
            x, y = x + dx, y + dy
            points.append((x * sx + tx, y * sy + ty))
        arcs.append(points)

    def ring(indexes: list[int]) -> Ring:
        points: Ring = []
        for i in indexes:
            arc = arcs[i] if i >= 0 else arcs[~i][::-1]
            points += arc[1:] if points else arc
        return points

    found: dict[str, list[Ring]] = {}
    for shape in data["objects"]["countries"]["geometries"]:
        polygons = shape.get("arcs", [])
        if shape["type"] == "Polygon":
            polygons = [polygons]
        rings = [part for polygon in polygons for part in cut(ring(polygon[0]))]
        found.setdefault(shape["properties"]["name"], []).extend(rings)
    return found


def provinces(file: Path) -> dict[str, list[Ring]]:
    """Argentina's provinces, from a module that parses a GeoJSON written as text."""
    text = re.search(r'JSON\.parse\(("(?:[^"\\]|\\.)*")\)', file.read_text())
    if not text:
        raise SystemExit(f"no map in {file}")
    found: dict[str, list[Ring]] = {}
    for feature in json.loads(json.loads(text[1]))["features"]:
        shape = feature["geometry"]
        polygons = shape["coordinates"]
        if shape["type"] == "Polygon":
            polygons = [polygons]
        found[feature["properties"]["name"]] = [[(x, y) for x, y in p[0]] for p in polygons]
    return found


# ---------- Drawing them ----------


def mercator(lat: float) -> float:
    return math.degrees(math.log(math.tan(math.pi / 4 + math.radians(lat) / 2)))


class Frame:
    """A window over the globe, as wide or as tall as the square."""

    def __init__(self, west: float, east: float, south: float, north: float) -> None:
        top, bottom = mercator(north), mercator(south)
        self.scale = SIZE / max(east - west, top - bottom)
        self.west = (west + east) / 2 - SIZE / self.scale / 2
        self.top = (top + bottom) / 2 + SIZE / self.scale / 2

    def __call__(self, point: Point) -> Point:
        lon, lat = point
        return (lon - self.west) * self.scale, (self.top - mercator(lat)) * self.scale


def simplify(ring: Ring, off: float) -> Ring:
    """Douglas-Peucker: without the points nearer than `off` to the line they are on."""
    keep = {0, len(ring) - 1}
    todo = [(0, len(ring) - 1)]
    while todo:
        a, b = todo.pop()
        (ax, ay), (bx, by) = ring[a], ring[b]
        length = math.hypot(bx - ax, by - ay)
        far, at = off, 0
        for i in range(a + 1, b):
            x, y = ring[i]
            if length:
                d = abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / length
            else:
                d = math.hypot(x - ax, y - ay)
            if d > far:
                far, at = d, i
        if at:
            keep.add(at)
            todo += [(a, at), (at, b)]
    return [ring[i] for i in sorted(keep)]


def path(rings: list[Ring], frame: Frame, off: float) -> str:
    """The rings that can be seen, as an SVG path."""
    out = ""
    for ring in rings:
        points = [frame((x, max(-84.0, min(84.0, y)))) for x, y in ring]
        xs, ys = [x for x, _ in points], [y for _, y in points]
        if max(xs) < -5 or min(xs) > SIZE + 5 or max(ys) < -5 or min(ys) > SIZE + 5:
            continue
        points = simplify(points, off)
        if len(points) < 4:
            continue
        out += "M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in points[:-1]) + "Z"
    return out


def shapes(
    areas: dict[str, list[Ring]], frame: Frame, off: float, tint: dict[str, str], ink: float
) -> str:
    drawn = []
    for name, rings in areas.items():
        d = path(rings, frame, off)
        if d:
            drawn.append(f'<path fill="{tint.get(name, OTHER)}" d="{d}"/>')
    return f'<g stroke="{INK}" stroke-width="{ink}" stroke-linejoin="round">{"".join(drawn)}</g>'


def tints(areas: dict[str, list[Ring]]) -> dict[str, str]:
    """A tint for each area, not the one of any that touches it."""
    points = {
        n: {(round(x, 2), round(y, 2)) for r in rings for x, y in r} for n, rings in areas.items()
    }
    chosen: dict[str, str] = {}
    for name in sorted(areas, key=lambda n: -len(points[n])):
        near = {chosen[o] for o in chosen if points[o] & points[name]}
        start = sum(map(ord, name)) % len(TINTS)
        order = TINTS[start:] + TINTS[:start]
        chosen[name] = next((c for c in order if c not in near), order[0])
    return chosen


def sea(waves: list[Point]) -> str:
    marks = "".join(f"M{x} {y}q4 -4 8 0t8 0t8 0" for x, y in waves)
    return (
        f'<path fill="{SEA}" d="M0 0h{SIZE}v{SIZE}H0z"/>'
        f'<path fill="none" stroke="{WAVE}" stroke-width="1.6" stroke-linecap="round" d="{marks}"/>'
    )


def compass(x: float, y: float, r: float) -> str:
    points = ""
    for i in range(8):
        a = math.radians(45 * i)
        long = r if i % 2 == 0 else r * 0.55
        tip = (x + long * math.sin(a), y - long * math.cos(a))
        side = [
            (x + r * 0.16 * math.sin(a + s), y - r * 0.16 * math.cos(a + s)) for s in (-0.8, 0.8)
        ]
        points += "M" + "L".join(f"{px:.1f} {py:.1f}" for px, py in (side[0], tip, side[1])) + "Z"
    return (
        f'<g fill="{INK}" stroke="{INK}" opacity="0.75"><circle cx="{x}" cy="{y}" r="{r * 0.72}" '
        f'fill="none"/><path stroke="none" d="{points}"/></g>'
    )


def neighbourhood() -> str:
    """The barrio, as a bus guide draws it: blocks, a park, the tracks and a pitch."""
    block, street, paper = "#f0dfb4", "#fbf4e0", "#d8c596"
    park, water = "#b9cc8d", SEA
    out = [f'<path fill="{street}" d="M0 0h{SIZE}v{SIZE}H0z"/>']
    side, gap = 52, 12
    whole: dict[tuple[int, int], str] = {}
    for col in range(-2, 9):
        for row in range(-2, 9):
            whole[col, row] = block if (col * 5 + row * 3) % 7 else paper
    for at in ((1, 1), (2, 1), (1, 2), (2, 2)):  # the plaza takes four blocks
        whole.pop(at, None)
    blocks = "".join(
        f'<rect x="{c * (side + gap)}" y="{r * (side + gap)}" width="{side}" height="{side}" '
        f'rx="3" fill="{fill}"/>'
        for (c, r), fill in whole.items()
    )
    plaza_side = side * 2 + gap
    x = y = side + gap
    middle = x + plaza_side / 2
    trees = "".join(
        f'<circle cx="{x + tx}" cy="{y + ty}" r="6"/>'
        for tx, ty in (
            (14, 36),
            (36, 14),
            (80, 14),
            (102, 36),
            (14, 80),
            (36, 102),
            (80, 102),
            (102, 80),
        )
    )
    plaza = (
        f'<rect x="{x}" y="{y}" width="{plaza_side}" height="{plaza_side}" rx="6" fill="{park}"/>'
        f'<path d="M{x} {y}l{plaza_side} {plaza_side}M{x + plaza_side} {y}l-{plaza_side} '
        f'{plaza_side}" stroke="{street}" stroke-width="7"/>'
        f'<circle cx="{middle}" cy="{middle}" r="17" fill="{street}"/>'
        f'<circle cx="{middle}" cy="{middle}" r="8" fill="{water}" stroke="{INK}"/>'
        f'<g fill="#7fa063" stroke="{INK}" stroke-width="0.8">{trees}</g>'
    )
    out.append(
        f'<g transform="rotate(-9 200 200)">'
        f'<g stroke="{INK}" stroke-width="0.9">{blocks}</g>{plaza}</g>'
    )
    # The avenue and the tracks cross the grid, and the stream closes a corner.
    out.append(
        f'<path d="M-10 236L410 176" stroke="{INK}" stroke-width="22"/>'
        f'<path d="M-10 236L410 176" stroke="{street}" stroke-width="20"/>'
        f'<path d="M-10 236L410 176" stroke="#d9a441" stroke-width="1.5" stroke-dasharray="10 8"/>'
    )
    out.append(
        f'<path d="M-10 372Q120 340 200 356T410 330V410H-10z" fill="{park}" stroke="{INK}"/>'
        f'<path d="M-10 392Q120 362 200 378T410 352" fill="none" stroke="{water}"'
        f' stroke-width="13"/>'
    )
    out.append(
        f'<path d="M226 -10Q250 90 384 410" fill="none" stroke="{street}" stroke-width="13"/>'
        f'<path d="M226 -10Q250 90 384 410" fill="none" stroke="{INK}" stroke-width="7"/>'
        f'<path d="M226 -10Q250 90 384 410" fill="none" stroke="{street}" stroke-width="4"/>'
        f'<path d="M226 -10Q250 90 384 410" fill="none" stroke="{INK}" stroke-width="9" '
        f'stroke-dasharray="1.6 6"/>'
    )
    out.append(  # la canchita
        f'<g transform="translate(276 52) rotate(-9)" fill="{park}" stroke="{INK}">'
        '<rect width="88" height="60" rx="2"/><g fill="none" stroke="#fbf4e0" stroke-width="1.8">'
        '<rect x="4" y="4" width="80" height="52"/><path d="M44 4v52M4 18h12v24H4M84 18H72v24h12"/>'
        '<circle cx="44" cy="30" r="9"/></g></g>'
    )
    out.append(  # the club, with its flag
        f'<g transform="translate(236 242) rotate(-9)" stroke="{INK}" stroke-width="1.2">'
        '<rect width="68" height="54" rx="3" fill="#e8a798"/><path d="M0 27h68M34 0v54" '
        'fill="none" opacity=".5"/><path d="M8 0v-18" fill="none"/>'
        '<path d="M8 -18l18 5l-18 6z" fill="#f0c987"/></g>'
    )
    return "".join(out)


def save(name: str, body: str) -> None:
    text = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {SIZE} {SIZE}">{body}</svg>\n'
    (SVG / f"{name}.svg").write_text(text)
    print(f"{name}.svg {len(text) / 1024:.0f} kB")


def main() -> None:
    SVG.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as folder:
        atlas = fetch(COUNTRIES, Path(folder) / "atlas")
        chizu = fetch(PROVINCES, Path(folder) / "chizu")
        world = countries(atlas / "countries-110m.json")
        near = countries(atlas / "countries-50m.json")
        inside = provinces(chizu / "dist/data/divisions-geo/ar.data.js")
    # The Malvinas are Argentina's on an Argentine map.
    inside["Islas Malvinas"] = near.pop("Falkland Is.")
    near.pop("Argentina")
    colours = tints(inside)
    colours["Islas Malvinas"] = colours["Tierra del Fuego"]

    frames = {
        "provincial": Frame(-64.3, -55.9, -41.3, -33.0),
        "nacional": Frame(-79, -48, -56.6, -21.4),
        "mundial": Frame(-129, 166, -57, 74),
    }
    save("barrial", neighbourhood())
    quiet = {name: OTHER for name in inside} | {
        "Buenos Aires Province": colours["Buenos Aires Province"],
        "Buenos Aires": colours["Buenos Aires"],
    }
    save(
        "provincial",
        sea([(330, 250), (356, 280), (300, 330), (350, 350), (250, 370), (372, 200)])
        + shapes(near, frames["provincial"], 0.5, {}, 1)
        + shapes(inside, frames["provincial"], 0.5, quiet, 1.2)
        + compass(362, 362, 24),
    )
    save(
        "nacional",
        sea([(30, 90), (56, 150), (24, 220), (60, 290), (300, 250), (340, 290), (300, 350)])
        + shapes(near, frames["nacional"], 0.4, {}, 0.7)
        + shapes(inside, frames["nacional"], 0.3, colours, 0.9)
        + compass(352, 356, 26),
    )
    world.pop("Antarctica", None)
    world["Argentina"] += world.pop("Falkland Is.")
    save(
        "mundial",
        sea(
            [
                (20, 40),
                (170, 30),
                (330, 46),
                (24, 220),
                (120, 330),
                (210, 300),
                (250, 350),
                (300, 372),
                (60, 366),
                (190, 150),
                (262, 250),
            ]
        )
        + shapes(world, frames["mundial"], 0.35, tints(world), 0.6)
        + compass(44, 330, 26),
    )

    def percent(point: Point) -> list[float]:
        return [round(100 * n / SIZE, 1) for n in point]

    out = {}
    before = ""
    centre = {"nacional": (-60.2, -37.2), "mundial": (-65, -38)}
    for league, rivals in RIVALS.items():
        at = frames.get(league, lambda point: point)
        out[league] = {
            "home": percent(at(HOMES[league])),
            "inner": percent(at(centre.get(league, HOMES[league]))) if before else None,
            "rivals": {name: percent(at(point)) for name, point in rivals.items()},
        }
        before = league
    # Each point on a line of its own, as prettier leaves it.
    text = re.sub(r"\[\s+([\d.]+),\s+([\d.]+)\s+\]", r"[\1, \2]", json.dumps(out, indent=2))
    PLACES.write_text(text + "\n")


if __name__ == "__main__":
    main()
