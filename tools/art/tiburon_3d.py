# /// script
# requires-python = "==3.13.*"
# dependencies = ["bpy==5.3.1", "numpy", "pillow", "resvg-py"]
# ///
"""Tiburón in 3D, and his victory scene with him: an experiment, which the app doesn't use.

    uv run tools/art/tiburon_3d.py still OUT.png [SECOND]     # one picture
    uv run tools/art/tiburon_3d.py blend OUT.blend [SECOND]   # the scene, to open it in Blender
    uv run tools/art/tiburon_3d.py frames FOLDER [FIRST STEP] # all of it, 30 a second (minutes)

The whole model is this file: its shapes, the locks of his hair and the nodes of its inks are made
here, in Blender's Python, and his face and his vest are his portrait's (tiburon.py), projected from
the front. It is drawn in flat inks, with a black line around: a copy of each shape, a little larger
and seen from inside. `frames` leaves pictures to join with ffmpeg:

    ffmpeg -framerate 30 -i FOLDER/%04d.png -pix_fmt yuv420p OUT.mp4

What it lacks: the hair. From the front it is spikier than the portrait's, and its locks still show
as separate pieces (LOCKS, `path` and `lock_mesh`).

1 unit is 100 of the portrait's: x to the right, y away from the camera, z up. The middle of his head
is 0.
"""

# ruff: noqa: E501, E741, I001, S311

import math
import random
import sys
import tempfile
from pathlib import Path

import bpy  # first: the two below come with it
import bmesh
import numpy as np
import resvg_py
import tiburon as T
from cast.kit import curve, shape
from mathutils import Matrix, Vector
from PIL import Image

# --- His face and his vest, as pictures -----------------------------------------------------------

parts = {
    **T.REST,
    "mouth": T.SENAS["04"]["mouth"],
    "toothpick": "",
    "brow-right": f'<g transform="translate(0 -17)">{T.REST["brow-right"]}</g>',
}
outline = (
    curve(T.HAIR_OUTSIDE, closed=False) + curve(T.HAIRLINE, closed=False).replace("M", "L", 1) + "Z"
)
FACE = (
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="64 66 400 400"><rect x="0" y="0" width="600" height="600" fill="{T.SKIN}"/>'
    + shape(T.STRAND_SHADOW, T.SHADE)
    + shape(T.STRAND_SHADOW_LOW, T.SHADE)
    + "".join(parts.values())
    + f'<path d="{outline}" fill="{T.HAIR_DARK}" stroke="{T.INK}" stroke-width="5"/></svg>'
)
edge = f'stroke="{T.INK}" stroke-width="4.7" stroke-linejoin="round" stroke-linecap="round"'
OPEN = "M221 400L226 470L234 484L238 516L272 617L307 516L311.5 484L318 470L323 400Z"
BODY = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="64 400 416 312"><rect x="0" y="380" width="700" height="400" fill="{T.VEST}"/><path d="{OPEN}" fill="{T.SHIRT}" {edge}/><path d="M240 470L262 492L252 512ZM304 470L282 492L292 512Z" fill="{T.SHADE}"/><path {edge} fill="none" d="M272 617V720"/><circle cx="280" cy="640" r="6.4" fill="{T.VEST}" stroke="{T.INK}" stroke-width="3"/><path fill="{T.TEAL}" {edge} d="M325 520L345 494L364.7 521Z"/><rect x="323" y="518" width="44" height="9" fill="#4a4b4e" {edge}/></svg>'

TEXTURES = Path(tempfile.mkdtemp())
for name, svg, wide in (("face", FACE, 2400), ("body", BODY, 2080)):
    (TEXTURES / f"{name}.png").write_bytes(bytes(resvg_py.svg_to_bytes(svg_string=svg, width=wide)))

# --- The model --------------------------------------------------------------------------------------

INK, SHADE = T.INK, T.SHADE


def P(x, y, d=0):
    return Vector(((x - 264) / 100, d, (266 - y) / 100))


def lin(h):
    c = [int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c] + [1]


bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
COL = S.collection
LIGHT = Vector((-0.55, -0.62, 0.56)).normalized()


class N:  # a small helper to wire shader nodes
    def __init__(s, name):
        s.m = bpy.data.materials.new(name)
        s.m.use_nodes = True
        s.t = s.m.node_tree
        s.t.nodes.clear()

    def n(s, kind, ins=(), **kw):
        x = s.t.nodes.new("ShaderNode" + kind)
        for k, v in kw.items():
            setattr(x, k, v)
        for i, v in ins.items() if isinstance(ins, dict) else enumerate(ins):
            if v is None:
                continue
            if isinstance(v, bpy.types.NodeSocket):
                s.t.links.new(v, x.inputs[i])
            else:
                x.inputs[i].default_value = v
        return x

    def out(s, shader):
        s.t.links.new(shader, s.n("OutputMaterial").inputs[0])
        return s.m

    def math(s, op, *a):
        return s.n("Math", a, operation=op).outputs[0]

    def ramp(s, f, stops):
        r = s.n("ValToRGB", [f])
        c = r.color_ramp
        c.interpolation = "CONSTANT"
        while len(c.elements) < len(stops):
            c.elements.new(0.5)
        for e, (p, h) in zip(c.elements, stops, strict=True):
            e.position = p
            e.color = lin(h)
        return r.outputs[0]

    def lit(s, light=LIGHT):
        g = s.n("NewGeometry")
        return s.math(
            "MULTIPLY_ADD",
            s.n("VectorMath", [g.outputs["Normal"], tuple(light)], operation="DOT_PRODUCT").outputs[
                "Value"
            ],
            0.5,
            0.5,
        )


RIMS = []


def rim(n, col, to="#e2542c", cut=0.5):
    g = n.n("NewGeometry")
    f = n.n(
        "VectorMath", [g.outputs["Normal"], g.outputs["Incoming"]], operation="DOT_PRODUCT"
    ).outputs["Value"]
    b = n.n(
        "VectorMath", [g.outputs["Normal"], (0.35, 0.55, 0.75)], operation="DOT_PRODUCT"
    ).outputs["Value"]
    v = n.n("Value")
    v.outputs[0].default_value = 1
    RIMS.append(v)
    on = n.math(
        "MULTIPLY",
        n.math("MULTIPLY", n.math("LESS_THAN", f, 1 - cut), n.math("GREATER_THAN", b, 0.62)),
        v.outputs[0],
    )
    return n.n("MixRGB", [on, col, tuple(lin(to))]).outputs[0]


def toon(name, stops, light=LIGHT, sun=None):
    n = N(name)
    c = n.ramp(n.lit(light), stops)
    if sun:
        c = rim(n, c, sun)
    return n.out(n.n("Emission", [c]).outputs[0])


def flat(name, h):
    n = N(name)
    return n.out(n.n("Emission", [tuple(lin(h))]).outputs[0])


def ink():
    n = N("ink")
    g = n.n("NewGeometry")
    return n.out(
        n.n(
            "MixShader",
            [
                g.outputs["Backfacing"],
                n.n("Emission", [tuple(lin(INK))]).outputs[0],
                n.n("BsdfTransparent").outputs[0],
            ],
        ).outputs[0]
    )


def drawn(name, img, x0, y0, w, h, shade, back=None):
    """The drawing projected from the front, times a shade; what looks back is `back`."""
    n = N(name)
    c = n.n("SeparateXYZ", [n.n("TexCoord").outputs["Object"]]).outputs
    u = n.math("DIVIDE", n.math("SUBTRACT", n.math("MULTIPLY_ADD", c[0], 100, 264), x0), w)
    v = n.math(
        "SUBTRACT",
        1,
        n.math("DIVIDE", n.math("SUBTRACT", n.math("MULTIPLY_ADD", c[2], -100, 266), y0), h),
    )
    i = n.n(
        "TexImage",
        [n.n("CombineXYZ", [u, v]).outputs[0]],
        image=bpy.data.images.load(str(TEXTURES / img)),
        extension="EXTEND",
    ).outputs[0]
    if back:
        far = n.math("GREATER_THAN", c[1], back[1])
        if len(back) > 2:
            far = n.math(
                "MULTIPLY",
                n.math(
                    "GREATER_THAN",
                    n.math("MULTIPLY_ADD", n.math("MINIMUM", c[2], 0), 0.6, c[1]),
                    back[1],
                ),
                n.math("GREATER_THAN", c[2], back[2]),
            )
        i = n.n("MixRGB", [far, i, tuple(lin(back[0]))]).outputs[0]
    i = n.n("MixRGB", [1, i, n.ramp(n.lit(), shade)], blend_type="MULTIPLY").outputs[0]
    return n.out(n.n("Emission", [i]).outputs[0])


INKM = ink()


def add(name, verts, faces, mat, line=0.045, sub=0, parent=None, loc=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    b = bmesh.new()
    b.from_mesh(me)
    bmesh.ops.recalc_face_normals(b, faces=b.faces)
    b.to_mesh(me)
    b.free()
    for p in me.polygons:
        p.use_smooth = True
    o = bpy.data.objects.new(name, me)
    COL.objects.link(o)
    me.materials.append(mat)
    if loc is not None:
        me.transform(Matrix.Translation(-loc))
        o.location = loc
    if sub:
        m = o.modifiers.new("s", "SUBSURF")
        m.levels = m.render_levels = sub
    if line:
        me.materials.append(INKM)
        m = o.modifiers.new("ink", "SOLIDIFY")
        m.thickness = line
        m.offset = 1
        m.use_flip_normals = True
        m.material_offset = 1
        m.use_rim = False
    if parent:
        o.parent = parent
        o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o


def ball(name, r, mat, line, parent=None, loc=(0, 0, 0), nu=96, nv=48, f=None):
    V, F = [], []
    for i in range(nv + 1):
        a = math.pi * i / nv
        for j in range(nu):
            b = 2 * math.pi * j / nu
            q = Vector(
                (
                    math.sin(a) * math.cos(b) * r[0],
                    math.sin(a) * math.sin(b) * r[1],
                    math.cos(a) * r[2],
                )
            )
            V.append((f(q) if f else q) + Vector(loc))
    for i in range(nv):
        for j in range(nu):
            F.append(
                (i * nu + j, i * nu + (j + 1) % nu, (i + 1) * nu + (j + 1) % nu, (i + 1) * nu + j)
            )
    o = add(name, V, F, mat, line, parent=parent)
    b = bmesh.new()
    b.from_mesh(o.data)
    bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-4)
    bmesh.ops.recalc_face_normals(b, faces=b.faces)
    b.to_mesh(o.data)
    b.free()
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def loft(name, rings, mat, line=0.045, n=48, parent=None, cap=True, power=2, smooth=False):
    """Rings of (middle, half-width vector, half-depth vector), from one end to the other."""
    if smooth:
        R = [tuple(Vector(v) for v in q) for q in rings]
        out = []

        def cr(i, t, k):
            q = [R[max(0, min(len(R) - 1, j))][k] for j in (i - 1, i, i + 1, i + 2)]
            return 0.5 * (
                (2 * q[1])
                + (q[2] - q[0]) * t
                + (2 * q[0] - 5 * q[1] + 4 * q[2] - q[3]) * t * t
                + (3 * q[1] - q[0] - 3 * q[2] + q[3]) * t**3
            )

        for i in range(len(R) - 1):
            for j in range(6):
                out.append(tuple(cr(i, j / 6, k) for k in range(3)))
        rings = out + [R[-1]]
    V, F = [], []
    for c, a, b in rings:
        for j in range(n):
            t = 2 * math.pi * j / n
            x, y = math.cos(t), math.sin(t)
            x = math.copysign(abs(x) ** (2 / power), x)
            y = math.copysign(abs(y) ** (2 / power), y)
            V.append(Vector(c) + Vector(a) * x + Vector(b) * y)
    for i in range(len(rings) - 1):
        for j in range(n):
            F.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
    if cap:
        F += [tuple(range(n)), tuple(range((len(rings) - 1) * n, len(rings) * n))]
    return add(name, V, F, mat, line, parent=parent)


def empty(name, loc, parent=None):
    o = bpy.data.objects.new(name, None)
    COL.objects.link(o)
    o.location = loc
    bpy.context.view_layer.update()
    if parent:
        o.parent = parent
        o.matrix_parent_inverse = parent.matrix_world.inverted()
    bpy.context.view_layer.update()
    return o


# --- The rig
ROOT = empty("root", (0, 0, 0))
NECK = empty("neck", P(272, 440), ROOT)
# --- The head
HR = Vector((1.545, 1.50, 1.41))
HEAD = ball(
    "head",
    HR,
    drawn(
        "face",
        "face.png",
        64,
        66,
        400,
        400,
        [(0, "#b9b8c4"), (0.24, "#ffffff")],
        ("#151718", -0.36, -0.75),
    ),
    0.085,
    NECK,
)
# --- The hair: a mass, and the locks that go over it
HAIRC = [(0, "#101213"), (0.30, "#191c1d"), (0.52, "#25292b"), (0.86, "#33383a")]


def hair_mat():
    n = N("hair")
    l = n.lit()
    base = n.ramp(l, HAIRC)
    # The sheen: a band along each lock, broken by a noise as the brush leaves it.
    g = n.n("NewGeometry")
    h = (LIGHT + Vector((0, -1, 0.25))).normalized()
    s = n.n("VectorMath", [g.outputs["Normal"], tuple(h)], operation="DOT_PRODUCT").outputs["Value"]
    uv = n.n("UVMap")
    uv.uv_map = "lock"
    w = n.n("SeparateXYZ", [uv.outputs[0]]).outputs
    no = n.n(
        "TexNoise",
        {
            "Vector": n.n(
                "CombineXYZ", [n.math("MULTIPLY", w[0], 9), n.math("MULTIPLY", w[1], 1.6)]
            ).outputs[0],
            "Scale": 1.0,
        },
    ).outputs[0]
    band = n.math("ABSOLUTE", n.math("SUBTRACT", w[1], n.math("MULTIPLY_ADD", no, 0.5, 0.2)))
    on = n.math("MULTIPLY", n.math("LESS_THAN", band, 0.10), n.math("GREATER_THAN", s, 0.74))
    return n.out(
        n.n(
            "Emission", [rim(n, n.n("MixRGB", [on, base, tuple(lin("#4a4d4f"))]).outputs[0])]
        ).outputs[0]
    )


HAIRM = hair_mat()
MASS = ball(
    "mass", (1.70, 1.62, 1.45), toon("hairmass", HAIRC[:3]), 0.05, NECK, (-0.02, 0.60, 0.55)
)
SKULL = (Vector((0, 0, 0)), HR * 1.03)
LOCKS = []


def lock(root, tip, width, bulge, lift=0.35, thick=0.45, curl=0, seg=18):
    LOCKS.append(dict(root=root, tip=tip, w=width, b=bulge, lift=lift, k=thick, curl=curl, seg=seg))


def on_head(x, y, out=1.02):
    p = P(x, y)
    u = p.x / HR.x
    w = p.z / HR.z
    r = max(0, 1 - u * u - w * w)
    return Vector((p.x, -math.sqrt(r) * HR.y * out, p.z))


def path(L, t, sway=0):
    a, b = L["root"], L["tip"]
    p = a.lerp(b, t)
    c = Vector((0, 0.35, 0.35))
    n = ((a + b) / 2 - c).normalized()
    n = n if L.get("back") else (n * 0.30 + Vector((0, -0.12, 1))).normalized()
    p = (
        p
        + n * L["b"] * 4 * t * (1 - t) * (1 - 0.35 * t)
        + Vector((0, -0.25, 0.55)) * L["lift"] * math.sin(math.pi * min(1, t * 1.25)) * (1 - t)
    )
    # The tips flick out.
    p += Vector((math.copysign(1, b.x) if abs(b.x) > 0.3 else 0, -0.1, 0.5)) * L["curl"] * t**4
    q = Vector((p.x / SKULL[1].x, p.y / SKULL[1].y, p.z / SKULL[1].z))
    if q.length < 1.03 and t > 0.02:
        p = p * (1.03 / max(q.length, 0.2))
    if sway:
        p += Vector((0.10, 0.03, 0.05)) * sway * t**2
    return p


def lock_mesh(L, V, F, U, sway=0):
    n = 10
    s = L["seg"]
    base = len(V)
    c = Vector((0, 0.35, 0.25))
    for i in range(s + 1):
        t = i / s
        p = path(L, t, sway)
        tan = (path(L, min(1, t + 0.02), sway) - path(L, max(0, t - 0.02), sway)).normalized()
        out = p - c
        out = (out - tan * out.dot(tan)).normalized()
        side = tan.cross(out).normalized()
        f = L.get("full", 0.42)
        w = L["w"] * (min(1, 0.35 + 0.65 * t / f) if t < f else (1 - ((t - f) / (1 - f)) ** 1.2))
        w = max(w, 0.004)
        for j in range(n):
            a = 2 * math.pi * j / n
            V.append(p + side * math.cos(a) * w * 0.5 + out * (math.sin(a) * w * 0.5 * L["k"]))
            U.append((j / n if j <= n / 2 else 1 - j / n, t))
    for i in range(s):
        for j in range(n):
            F.append(
                (
                    base + i * n + j,
                    base + i * n + (j + 1) % n,
                    base + (i + 1) * n + (j + 1) % n,
                    base + (i + 1) * n + j,
                )
            )
    F.append(tuple(base + j for j in range(n)))
    F.append(tuple(base + s * n + j for j in range(n)))


def Lk(rx, ry, tx, ty, td, w, b, lift=0.15, k=0.26, curl=0, full=0.45):
    lock(on_head(rx, ry), P(tx, ty, td), w, b, lift, k, curl)
    LOCKS[-1]["full"] = full


for a in [
    (117, 250, 100, 306, -0.15, 0.36, 0.02),
    (118, 226, 72, 292, -0.05, 0.62, 0.14),
    (124, 204, 50, 262, 0.05, 0.74, 0.24),
    (134, 186, 34, 222, 0.15, 0.80, 0.32),
    (152, 168, 28, 176, 0.3, 0.84, 0.38),
    (178, 155, 34, 128, 0.45, 0.88, 0.42),
    (208, 150, 66, 84, 0.65, 0.92, 0.42),
    (240, 149, 118, 46, 0.85, 0.94, 0.38),
    (272, 155, 190, 18, 1.05, 0.86, 0.32),
    (416, 250, 432, 302, -0.15, 0.36, 0.02),
    (413, 224, 458, 284, -0.05, 0.60, 0.14),
    (405, 202, 482, 248, 0.05, 0.72, 0.24),
    (394, 183, 494, 208, 0.15, 0.78, 0.32),
    (376, 165, 492, 162, 0.3, 0.84, 0.38),
    (350, 154, 478, 118, 0.45, 0.88, 0.40),
    (324, 151, 440, 56, 0.65, 0.92, 0.40),
    (302, 154, 370, 22, 0.9, 0.90, 0.36),
    (288, 158, 280, 6, 1.1, 0.74, 0.32),
    # over them, thinner
    (121, 214, 60, 276, -0.1, 0.26, 0.24, 0.15, 0.45, 0.0, 0.3),
    (142, 177, 26, 200, 0.15, 0.32, 0.44, 0.15, 0.45, 0.0, 0.3),
    (192, 152, 44, 106, 0.5, 0.34, 0.54, 0.15, 0.45, 0.0, 0.3),
    (256, 151, 150, 28, 0.9, 0.34, 0.46, 0.15, 0.45, 0.0, 0.3),
    (409, 212, 474, 268, -0.1, 0.26, 0.24, 0.15, 0.45, 0.0, 0.3),
    (386, 174, 500, 186, 0.15, 0.32, 0.44, 0.15, 0.45, 0.0, 0.3),
    (338, 152, 472, 72, 0.45, 0.44, 0.50, 0.15, 0.40, 0.12, 0.4),
    (312, 152, 408, 34, 0.8, 0.32, 0.48, 0.15, 0.45, 0.0, 0.3),
]:
    Lk(*a)
for i in range(13):
    a = math.radians(-20 + 220 * i / 12)
    j = (i * 7) % 5 / 5
    c, s_ = math.cos(a), math.sin(a)
    lock(
        Vector((c * 0.35, 0.55 + s_ * 0.35, 1.95)),
        Vector((c * (1.66 + 0.12 * j), 0.62 + s_ * (1.62 + 0.1 * j), -0.35 - 0.3 * j)),
        0.95,
        0.85,
        0,
        0.25,
        0,
    )
    LOCKS[-1]["back"] = 1
for i in range(8):
    a = math.radians(8 + 164 * i / 7)
    j = (i * 3) % 4 / 4
    c, s_ = math.cos(a), math.sin(a)
    lock(
        Vector((c * 0.25, 0.55 + s_ * 0.3, 2.0)),
        Vector((c * 1.88, 0.62 + s_ * 1.85, 0.5 - 0.7 * j)),
        0.60,
        0.72,
        0,
        0.3,
        0.0,
    )
    LOCKS[-1]["back"] = 1


def hair_obj(locks, name, line=0.045, parent=NECK):
    V, F, U = [], [], []
    for L in locks:
        lock_mesh(L, V, F, U)
    o = add(name, V, F, HAIRM, line)
    uv = o.data.uv_layers.new(name="lock")
    for l in o.data.loops:
        uv.data[l.index].uv = U[l.vertex_index]
    o.parent = parent
    o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o


HAIR = hair_obj([L for L in LOCKS if not L.get("strand")], "hair")


# The strand that falls over his face.
def tube(name, pts, ws, mat, line=0.04, k=0.5, parent=NECK, n=10, c=Vector((0, 0.3, 0))):
    V, F, U = [], [], []

    # Through the points, smoothly.
    def cr(i, t):
        q = [pts[max(0, min(len(pts) - 1, j))] for j in (i - 1, i, i + 1, i + 2)]
        return 0.5 * (
            (2 * q[1])
            + (q[2] - q[0]) * t
            + (2 * q[0] - 5 * q[1] + 4 * q[2] - q[3]) * t * t
            + (3 * q[1] - q[0] - 3 * q[2] + q[3]) * t**3
        )

    run = [
        (cr(i, j / 8), ws[i] + (ws[i + 1] - ws[i]) * j / 8)
        for i in range(len(pts) - 1)
        for j in range(8)
    ] + [(pts[-1], ws[-1])]
    for i, (p, w) in enumerate(run):
        tan = (run[min(len(run) - 1, i + 1)][0] - run[max(0, i - 1)][0]).normalized()
        out = p - c
        out = (out - tan * out.dot(tan)).normalized()
        side = tan.cross(out)
        for j in range(n):
            a = 2 * math.pi * j / n
            V.append(p + side * math.cos(a) * w / 2 + out * math.sin(a) * w / 2 * k)
            U.append((j / n if j <= n / 2 else 1 - j / n, i / len(run)))
    for i in range(len(run) - 1):
        for j in range(n):
            F.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
    F += [tuple(range(n)), tuple(range((len(run) - 1) * n, len(run) * n))]
    o = add(name, V, F, mat, line)
    uv = o.data.uv_layers.new(name="lock")
    for l in o.data.loops:
        uv.data[l.index].uv = U[l.vertex_index]
    if parent:
        o.parent = parent
        o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o


def F_(x, y, off):
    v = on_head(x, y)
    return v + v.normalized() * off


STRAND = tube(
    "strand",
    [
        F_(286, 158, 0.10),
        F_(300, 136, 0.42),
        F_(324, 122, 0.58),
        F_(346, 138, 0.50),
        F_(358, 172, 0.32),
        F_(369, 212, 0.20),
        F_(386, 248, 0.13),
        F_(406, 270, 0.13),
        P(438, 276, -0.62),
    ],
    [0.08, 0.15, 0.18, 0.17, 0.15, 0.12, 0.09, 0.06, 0.01],
    HAIRM,
)
# --- The toothpick
pa = F_(340, 321, -0.02)
pb = pa + Vector((0.40, -0.36, -0.26))
wood = toon("wood", [(0, "#c89a66"), (0.4, "#efc592")])
tube("pick", [pa, pa.lerp(pb, 0.5), pb], [0.062, 0.062, 0.062], wood, 0.03, 1)
tube(
    "picktip",
    [pb, pb.lerp(pb + (pb - pa), 0.06), pb + (pb - pa) * 0.12],
    [0.064, 0.064, 0.05],
    flat("burnt", "#8d6a43"),
    0.03,
    1,
)
# --- The body
blk = flat("black", INK)
loft(
    "neckm",
    [
        (P(272, 380), (0.09, 0, 0), (0, 0.09, 0)),
        (P(272, 450), (0.09, 0, 0), (0, 0.09, 0)),
        (P(272, 475), (0.3, 0, 0), (0, 0.3, 0)),
    ],
    blk,
    0.0,
    parent=ROOT,
)
vest = drawn(
    "vest", "body.png", 64, 400, 416, 312, [(0, "#8f8f96"), (0.36, "#ffffff")], ("#343537", 0.05)
)
prof = [
    (437, 0.42, 0.30),
    (444, 0.62, 0.38),
    (455, 0.86, 0.46),
    (480, 0.95, 0.54),
    (516, 1.00, 0.60),
    (560, 1.04, 0.62),
    (600, 0.98, 0.60),
    (640, 0.84, 0.56),
    (700, 0.90, 0.58),
]
TORSO = loft(
    "torso",
    [(P(272, y), (w, 0, 0), (0, d, 0)) for y, w, d in prof],
    vest,
    0.05,
    n=72,
    parent=ROOT,
    power=2.5,
)
white = toon("shirt", [(0, SHADE), (0.36, "#f1f1f4")], sun="#f3a184")
for s in (-1, 1):

    def X(x, s=s):
        return 272 + s * x

    # Shoulder and upper arm, then the rolled sleeve.
    r = [
        (P(X(84), 466), (0.08, 0, 0.06 * s), (0, 0.24, 0)),
        (P(X(104), 474), (0.19, 0, 0.15 * s), (0, 0.36, 0)),
        (P(X(122), 492), (0.24, 0, 0.16 * s), (0, 0.40, 0)),
        (P(X(134), 520), (0.25, 0, 0.10 * s), (0, 0.40, 0)),
        (P(X(140), 548), (0.25, 0, 0.05 * s), (0, 0.39, 0)),
        (P(X(143), 566), (0.25, 0, 0.03 * s), (0, 0.38, 0)),
    ]
    loft(f"arm{s}", r, white, 0.05, parent=ROOT, smooth=True)
    r = [
        (P(X(140), 540), (0.24, 0, 0), (0, 0.36, 0)),
        (P(X(142), 546), (0.33, 0, 0.03 * s), (0, 0.44, 0)),
        (P(X(146), 566), (0.35, 0, 0.03 * s), (0, 0.46, 0)),
        (P(X(150), 578), (0.31, 0, 0.03 * s), (0, 0.42, 0)),
    ]
    loft(f"roll{s}", r, white, 0.05, parent=ROOT, smooth=True)
    r = [
        (P(X(148), 572), (0.30, 0, 0), (0, 0.42, 0)),
        (P(X(152), 580), (0.38, 0, 0.03 * s), (0, 0.49, 0)),
        (P(X(156), 602), (0.40, 0, 0.03 * s), (0, 0.50, 0)),
        (P(X(158), 615), (0.34, 0, 0.03 * s), (0, 0.44, 0)),
    ]
    loft(f"cuff{s}", r, white, 0.05, parent=ROOT, smooth=True)
    loft(
        f"fore{s}",
        [
            (P(X(158), 600), (0.06, 0, 0), (0, 0.06, 0)),
            (P(X(165), 700), (0.06, 0, 0), (0, 0.06, 0)),
        ],
        blk,
        0,
        parent=ROOT,
    )
    # The collar: a leaf that folds over the vest.
    a = [
        P(X(2), 458, -0.66),
        P(X(35), 422, -0.34),
        P(X(52), 438, -0.46),
        P(X(55), 494, -0.84),
        P(X(24), 466, -0.80),
    ]
    back = [P(X(35), 422, -0.30), P(X(52), 438, -0.42), P(X(46), 436, 0.40), P(X(30), 420, 0.36)]
    V = a + [v + Vector((0, 0.07, 0)) for v in a]
    f = [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5)] + [
        (i, (i + 1) % 5, (i + 1) % 5 + 5, i + 5) for i in range(5)
    ]
    o = add(f"collar{s}", V, f, white, 0.05, parent=ROOT)
    [setattr(p, "use_smooth", False) for p in o.data.polygons]
    V = back + [v + Vector((-0.05 * s, 0, 0)) for v in back]
    f = [(0, 1, 2, 3), (7, 6, 5, 4)] + [(i, (i + 1) % 4, (i + 1) % 4 + 4, i + 4) for i in range(4)]
    o = add(f"band{s}", V, f, white, 0.05, parent=ROOT)
teal = toon("tie", [(0, "#1a4448"), (0.45, "#28595f"), (0.93, "#356d73")])
loft(
    "knot",
    [
        (P(272, 456, -0.70), (0.24, 0, 0), (0, 0.09, 0)),
        (P(272, 464, -0.76), (0.23, 0, 0), (0, 0.13, 0)),
        (P(272, 487, -0.78), (0.10, 0, 0), (0, 0.09, 0)),
    ],
    teal,
    0.045,
    parent=ROOT,
    n=24,
    power=3,
)
loft(
    "tail",
    [
        (P(272, 484, -0.76), (0.09, 0, 0), (0, 0.05, 0)),
        (P(272, 516, -0.80), (0.17, 0, 0), (0, 0.05, 0)),
        (P(272, 566, -0.82), (0.23, 0, 0), (0, 0.05, 0)),
        (P(272, 612, -0.80), (0.02, 0, 0), (0, 0.03, 0)),
    ],
    teal,
    0.045,
    parent=ROOT,
    n=24,
    power=4,
)
# --- How it's drawn
S.render.engine = "CYCLES"
S.cycles.samples = 12
S.cycles.use_denoising = False
S.cycles.max_bounces = 0
S.cycles.transparent_max_bounces = 24
S.cycles.pixel_filter_type = "BLACKMAN_HARRIS"
S.cycles.filter_width = 1.5
S.view_settings.view_transform = "Standard"
S.render.film_transparent = False
S.render.threads_mode = "AUTO"
S.render.use_persistent_data = True
W = bpy.data.worlds.new("w")
S.world = W
W.use_nodes = True
W.node_tree.nodes["Background"].inputs[0].default_value = lin("#123a42")
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
COL.objects.link(cam)
S.camera = cam
cam.data.lens = 70
cam.data.sensor_width = 36


def look(at, frm):
    cam.location = frm
    cam.rotation_euler = (Vector(at) - Vector(frm)).to_track_quat("-Z", "Y").to_euler()


# --- The scene ---------------------------------------------------------------------------------------


def soft(a, b, t):
    """From 0 at `a` to 1 at `b`, without a jerk."""
    u = min(1, max(0, (t - a) / (b - a)))
    return u * u * (3 - 2 * u)


LEVEL, EYE, DIST = -2.86, -1.5, 13.0
# --- The camera: level, at the height of the horizon, so the frame is as in the drawn scene
cam.data.lens = 36 * DIST / 11.68
cam.data.shift_y = 0.097
cam.rotation_euler = (math.pi / 2, 0, 0)
cam.data.clip_end = 2000
# --- The sea: rows that spread with the distance, and waves that keep their size on the screen
NR, NC = 300, 260
d = np.exp(np.linspace(math.log(4.2), math.log(420), NR))
u = np.linspace(-0.62, 0.62, NC)
Dg, Ug = np.meshgrid(d, u, indexing="ij")
LV = np.log(Dg)


def waves(t):
    # Near the camera few and large; crests are sharp, as inked ones.
    def crest(p):
        return 1 - np.abs(np.sin(p)) ** 0.75

    a = crest(
        LV * 7.5 + t * 0.55 + 0.55 * np.sin(Ug * 9 + t * 0.35) + 0.25 * np.sin(Ug * 21 - t * 0.5)
    )
    b = crest(LV * 4.3 + t * 0.38 + Ug * 6 - 0.6 * np.sin(Ug * 7 - t * 0.3) + 1.1)
    h = (0.62 * a + 0.5 * b) * np.minimum(0.020 * Dg, 0.62)
    r = np.hypot(Dg * Ug / 2.0, (Dg - DIST) / 1.7)
    return h * (1 - 0.55 * np.exp(-((r / 1.0) ** 4)))


V = np.stack([Dg * Ug, Dg - DIST, np.zeros_like(Dg)], -1).reshape(-1, 3)
F = [
    (i * NC + j, i * NC + j + 1, (i + 1) * NC + j + 1, (i + 1) * NC + j)
    for i in range(NR - 1)
    for j in range(NC - 1)
]


def sea_mat():
    n = N("sea")
    p = n.n("SeparateXYZ", [n.n("NewGeometry").outputs["Position"]]).outputs
    dist = n.math("ADD", p[1], DIST)
    hgt = n.math(
        "DIVIDE",
        n.math("SUBTRACT", p[2], LEVEL),
        n.math("MINIMUM", n.math("MULTIPLY", dist, 0.020), 0.62),
    )
    ux = n.math("DIVIDE", p[0], dist)
    lv = n.math("LOGARITHM", dist, math.e)
    base = n.ramp(n.math("DIVIDE", lv, 6), [(0, "#164f57"), (0.385, "#1f6f78"), (0.52, "#2f8790")])
    T_ = n.n("Value")
    T_.label = "t"

    def noise_(sx, sy, det=1.0):
        return n.n(
            "TexNoise",
            {
                "Vector": n.n(
                    "CombineXYZ",
                    [
                        n.math("MULTIPLY", ux, sx),
                        n.math("MULTIPLY_ADD", lv, sy, n.math("MULTIPLY", T_.outputs[0], 0.4)),
                    ],
                ).outputs[0],
                "Scale": 1.0,
                "Detail": det,
            },
        ).outputs[0]

    dark = n.math("LESS_THAN", hgt, 0.30)
    c = n.n("MixRGB", [n.math("MULTIPLY", dark, 0.35), base, tuple(lin("#0f3b42"))]).outputs[0]
    foam = n.math("GREATER_THAN", n.math("MULTIPLY_ADD", noise_(26, 5), 0.75, hgt), 1.24)
    c = n.n("MixRGB", [foam, c, tuple(lin("#f3e6c8"))]).outputs[0]
    # The sun on the water, under it and broken by the waves.
    sun = n.n("Value")
    sun.label = "sun"
    wide = n.math("SUBTRACT", 1, n.math("DIVIDE", n.math("ABSOLUTE", ux), 0.20))
    gl = n.math(
        "GREATER_THAN",
        n.math("ADD", n.math("MULTIPLY", wide, 0.42), n.math("MULTIPLY", noise_(16, 34), 0.8)),
        0.76,
    )
    gl = n.math("MULTIPLY", n.math("MULTIPLY", gl, sun.outputs[0]), n.math("GREATER_THAN", wide, 0))
    c = n.n("MixRGB", [gl, c, tuple(lin("#e04a24"))]).outputs[0]
    # Rings around him.
    on = n.n("Value")
    on.label = "rings"
    r = n.math(
        "SQRT",
        n.math(
            "ADD",
            n.math("POWER", n.math("DIVIDE", p[0], 1.62), 2),
            n.math("POWER", n.math("DIVIDE", p[1], 1.0), 2),
        ),
    )
    r = n.math("ADD", r, n.math("MULTIPLY", n.math("SUBTRACT", noise_(40, 16), 0.5), 0.35))
    k = n.math(
        "FRACT",
        n.math("SUBTRACT", n.math("MULTIPLY", r, 1.6), n.math("MULTIPLY", T_.outputs[0], 0.45)),
    )
    ring = n.math(
        "MULTIPLY",
        n.math("LESS_THAN", k, n.math("SUBTRACT", 0.42, n.math("MULTIPLY", r, 0.17))),
        n.math("LESS_THAN", r, 2.3),
    )
    c = n.n("MixRGB", [n.math("MULTIPLY", ring, on.outputs[0]), c, tuple(lin("#f3e6c8"))]).outputs[
        0
    ]
    return n.out(n.n("Emission", [c]).outputs[0]), T_, sun, on


SEAM, SEAT, SEASUN, SEARING = sea_mat()
SEA = add("sea", [tuple(v) for v in V], F, SEAM, 0)
if SEA.data.polygons[0].normal.z < 0:
    SEA.data.flip_normals()
SEA.data.materials.append(INKM)
m = SEA.modifiers.new("ink", "SOLIDIFY")
m.offset = 1
m.use_flip_normals = True
m.material_offset = 1
m.use_rim = False
m.thickness = 1
g = SEA.vertex_groups.new(name="far")  # its line, as thick on the screen at any distance
for i in range(NR):
    g.add(
        list(range(i * NC, (i + 1) * NC)),
        min(1, 0.0034 * d[i]) * (1 if d[i] < 60 else (60 / d[i]) ** 0.8),
        "REPLACE",
    )
m.vertex_group = "far"
m.thickness_vertex_group = 0


# --- The sun, its ring a little off its place, and the clouds
def disc(name, rad, mat, y, r0=0, n=160):
    V = [
        (math.cos(2 * math.pi * i / n) * r, 0, math.sin(2 * math.pi * i / n) * r)
        for r in (rad, r0)
        for i in range(n)
    ]
    o = add(
        name,
        V,
        [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] if r0 else [tuple(range(n))],
        mat,
        0,
    )
    o.location.y = y
    return o


SUN = disc("sun", 40, flat("red", "#e04a24"), 300)
SUN.scale = (1.65,) * 3
RING = disc("ring", 40.6, flat("cream", "#f3e6c8"), 299, 39.6)
RING.scale = (1.65,) * 3
rnd = random.Random(5)
CL = []
for x, z, w, h in [
    (-95, 62, 70, 2.6),
    (-75, 50, 46, 1.6),
    (60, 74, 80, 2.8),
    (88, 56, 46, 1.7),
    (-20, 86, 52, 1.8),
    (118, 38, 60, 2.2),
    (-128, 30, 60, 2.2),
    (10, 66, 40, 1.3),
]:
    n = 24
    top = [
        (
            x + w * (i / n - 0.5),
            0,
            z + h * math.sin(math.pi * i / n) * (0.5 + 0.3 * math.sin(i * 0.9)),
        )
        for i in range(n + 1)
    ]
    low = [
        (
            x + w * (i / n - 0.5),
            0,
            z - h * math.sin(math.pi * i / n) * (0.5 + 0.3 * math.sin(i * 0.7 + 1)),
        )
        for i in range(n, -1, -1)
    ]
    o = add("cloud", top + low, [tuple(range(2 * n + 2))], flat("cloud", "#1c515a"), 0)
    o.location.y = 320
    CL.append(o)
# --- Everything at a second
ME = [o for o in S.objects if o not in (SEA, SUN, RING, cam) and o not in CL and o.type == "MESH"]
FRONT = [L for L in LOCKS]


def hair_at(t):
    V, F_, U = [], [], []
    for i, L in enumerate(FRONT):
        lock_mesh(
            L, V, F_, U, 0.8 * math.sin(t * 2.1 + i * 0.45) + 0.4 * math.sin(t * 3.4 + i * 1.3)
        )
    HAIR.data.vertices.foreach_set("co", np.array([c for v in V for c in v], "f"))
    HAIR.data.update()


def scene(t):
    h = waves(t)
    V[:, 2] = LEVEL + h.reshape(-1)
    SEA.data.vertices.foreach_set("co", V.astype("f").reshape(-1))
    SEA.data.update()
    SEAT.outputs[0].default_value = t
    up = 1 - (1 - min(1, max(0, (t - 0.3) / 2.0))) ** 3
    z = -1.5 + 44 * 1.0 - 112 * (1 - up)
    SUN.location.z = z
    RING.location.z = z - 0.6
    RING.location.x = 0.9
    SEASUN.outputs[0].default_value = up if up > 0.35 else 0
    for o in CL:
        o.location.x = -t * 2.2 + 60 * (1 - soft(1.0, 2.6, t))
    # He looks away to the sun, and then turns to whoever is watching. The body follows the head.
    turn = soft(1.95, 3.25, t)
    body = soft(2.1, 3.5, t)
    breath = math.sin(t * 1.9)
    ROOT.rotation_euler = (
        0,
        math.radians(1.2 * math.sin(t * 1.1)),
        math.radians(-26 * (1 - body) + 3),
    )
    ROOT.location = (0, 0, 0.05 * breath)
    NECK.rotation_euler = (
        math.radians(-5 * soft(2.7, 3.6, t) + 3 * (1 - turn)),
        math.radians(5 * turn),
        math.radians(-32 * (1 - turn) - 3 * turn),
    )
    cam.location = (0, -DIST - 1.1 * (1 - soft(1.6, 5.0, t)), EYE)
    hair_at(t)


def shown(on):
    for o in ME:
        o.hide_render = not on
    SEARING.outputs[0].default_value = 1 if on else 0


# --- What it is asked for -----------------------------------------------------------------------------


def render(file, on, t):
    scene(t)
    shown(on)
    S.render.filepath = str(Path(file).resolve())
    bpy.ops.render.render(write_still=True)


def frames(folder, first=0, step=1):
    """The sea alone and with him, one over the other while he fades in."""
    folder = Path(folder)
    folder.mkdir(parents=True, exist_ok=True)
    for k in range(first, 151, step):
        t = k / 30
        file = folder / f"{k:04d}.png"
        seen = soft(1.8, 2.9, t)
        render(file, seen > 0, t)
        if 0 < seen < 1:
            him = Image.open(file).convert("RGB")
            render(file, False, t)
            Image.blend(Image.open(file).convert("RGB"), him, seen).save(file)


if __name__ == "__main__":
    S.render.resolution_x, S.render.resolution_y = 1280, 720
    S.render.image_settings.file_format = "PNG"
    S.render.image_settings.color_mode = "RGB"
    match sys.argv[1:]:
        case ["still", out, *at]:
            render(out, True, float(at[0]) if at else 4.0)
        case ["blend", out, *at]:
            scene(float(at[0]) if at else 4.0)
            shown(True)
            bpy.ops.file.pack_all()
            bpy.ops.wm.save_as_mainfile(filepath=str(Path(out).resolve()), compress=True)
        case ["frames", out, *which]:
            frames(out, *map(int, which))
        case _:
            sys.exit(__doc__)
