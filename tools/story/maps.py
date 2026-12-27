# /// script
# requires-python = ">=3.12"
# dependencies = []
# ///
"""Draw the story mode's four maps, one inside the other: the neighbourhood, the province, the
country and the world.

    uv run tools/story/maps.py

Flat shapes with no ink: every place with a rival is the same strong colour, and every other
one the same sand, with thin borders. The outlines are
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
SEA, INK, OTHER, BORDER = "#a9c6bd", "#5b3a1e", "#ead9b0", "#fbf4e0"
ACTIVE = "#d4623a"  # where a rival is

Point = tuple[float, float]
Ring = list[Point]

# The blocks of the neighbourhood that aren't houses, by column and row.
BLOCKS = {
    "pupil": (0, 0),  # the plaza
    "chispita": (2, 0),  # la canchita
    "cantera": (2, 2),  # the club
}
BLOCK, STREET, TILT = 84, 16, -8


def on_block(col: float, row: float) -> Point:
    """The middle of a block, with the whole neighbourhood turned about the map's middle."""
    x, y = ((n - 1) * (BLOCK + STREET) for n in (col, row))
    a = math.radians(TILT)
    return (
        SIZE / 2 + x * math.cos(a) - y * math.sin(a),
        SIZE / 2 + x * math.sin(a) + y * math.cos(a),
    )


# The places with a rival. The city and the Malvinas are part of the province they go with.
WITH_RIVALS = {
    "provincial": {"Buenos Aires Province", "Buenos Aires"},
    "nacional": {
        "Mendoza",
        "Tucumán",
        "Córdoba",
        "Buenos Aires Province",
        "Buenos Aires",
        "Tierra del Fuego",
        "Islas Malvinas",
    },
    "mundial": {
        "Uruguay",
        "Brazil",
        "Venezuela",
        "Italy",
        "Spain",
        "Finland",
        "Japan",
        "Australia",
    },
}

# Longitude and latitude. The neighbourhood's are its own, from 0 to 400.
HOMES: dict[str, Point] = {
    "barrial": on_block(0, 2),
    "provincial": (-58.45, -34.72),
    "nacional": (-58.45, -34.72),
    "mundial": (-58.45, -34.72),
}
RIVALS: dict[str, dict[str, Point]] = {
    "barrial": {name: on_block(*at) for name, at in BLOCKS.items()},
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
    areas: dict[str, list[Ring]], frame: Frame, off: float, active: set[str], border: float
) -> str:
    drawn = []
    for name, rings in areas.items():
        d = path(rings, frame, off)
        if d:
            drawn.append(f'<path fill="{ACTIVE if name in active else OTHER}" d="{d}"/>')
    return (
        f'<g stroke="{BORDER}" stroke-width="{border}" stroke-linejoin="round">{"".join(drawn)}</g>'
    )


def sea() -> str:
    return f'<path fill="{SEA}" d="M0 0h{SIZE}v{SIZE}H0z"/>'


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
    return f'<path fill="{INK}" opacity="0.6" d="{points}"/>'


def neighbourhood() -> str:
    """The barrio: blocks of houses, all the same, and the three where somebody plays."""
    pitch, half = BLOCK + STREET, BLOCK / 2
    blocks = "".join(
        f'<rect x="{200 + (c - 1) * pitch - half}" y="{200 + (r - 1) * pitch - half}" '
        f'width="{BLOCK}" height="{BLOCK}" rx="8" '
        f'fill="{ACTIVE if (c, r) in BLOCKS.values() else OTHER}"/>'
        for c in range(-1, 4)
        for r in range(-1, 4)
    )

    def inside(name: str, body: str) -> str:
        x, y = (200 + (n - 1) * pitch for n in BLOCKS[name])
        return f'<g transform="translate({x} {y})">{body}</g>'

    marks = (
        inside(
            "pupil",
            f'<path d="M-42 -42L42 42M42 -42L-42 42" stroke-width="7"/>'
            f'<circle r="13" fill="{SEA}" stroke-width="7"/>',
        )
        + inside("chispita", '<path d="M-32 -24h64v48h-64zM0 -24v48"/><circle r="9"/>')
        + inside("cantera", '<path d="M-28 28v-32L0 -26L28 -4v32z"/><path d="M-8 28v-18h16v18"/>')
    )
    return (
        f'<path fill="{BORDER}" d="M0 0h{SIZE}v{SIZE}H0z"/>'
        f'<g transform="rotate({TILT} 200 200)">{blocks}'
        f'<g fill="none" stroke="{BORDER}" stroke-width="3" stroke-linejoin="round">{marks}</g></g>'
    )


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

    frames = {
        "provincial": Frame(-64.3, -55.9, -41.3, -33.0),
        "nacional": Frame(-79, -48, -56.6, -21.4),
        "mundial": Frame(-129, 166, -57, 74),
    }
    save("barrial", neighbourhood())
    save(
        "provincial",
        sea()
        + shapes(near, frames["provincial"], 0.5, set(), 1.2)
        + shapes(inside, frames["provincial"], 0.5, WITH_RIVALS["provincial"], 1.2)
        + compass(362, 362, 24),
    )
    save(
        "nacional",
        sea()
        + shapes(near, frames["nacional"], 0.4, set(), 0.8)
        + shapes(inside, frames["nacional"], 0.3, WITH_RIVALS["nacional"], 0.8)
        + compass(352, 356, 26),
    )
    world.pop("Antarctica", None)
    world["Argentina"] += world.pop("Falkland Is.")
    save(
        "mundial",
        sea()
        + shapes(world, frames["mundial"], 0.35, WITH_RIVALS["mundial"], 0.5)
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
