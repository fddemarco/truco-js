"""The nine puppets: where each portrait is cut, and the body under it."""

# ruff: noqa: E501

from cast.kit import C, curve, ellipse

from victories.kit import box, disc, flat, outlined, stroke
from victories.puppet import LINE, Puppet, Sleeve, area, ring


def torso(colour: str, dark: str, ink: str, *inside: str, wide: float = 0) -> str:
    """The body from the neck to under the window's edge, and what is on it."""
    w = wide
    outline = [(224, 436), (168 - w, 452), (138 - w, 480), (140 - w, 560), (150 - w, 640), (150 - w, 820, C), (393 + w, 820, C),
               (393 + w, 640), (403 + w, 560), (405 + w, 480), (374 + w, 452), (318, 436)]  # fmt: skip
    side = [(405 + w, 480, C), (403 + w, 560), (393 + w, 640), (393 + w, 820, C), (366 + w, 820, C), (362 + w, 640), (366 + w, 540)]  # fmt: skip
    d = curve(outline)
    return "\n".join([outlined(d, colour, LINE, ink), flat(curve(side), dark), *inside, stroke(d, LINE, ink)])  # fmt: skip


def opening(colour: str, ink: str, top: float, low: float, y: float = 440) -> str:
    """What an open jacket shows: from `top` half as wide to `low`."""
    d = f"M{270 - top} {y}L{270 - low} 820H{270 + low}L{270 + top} {y}Z"
    return outlined(d, colour, LINE - 1, ink)


M = "#2c0924"
MANIACA = Puppet(
    "maniaca", chin=(320, 386), size=1.2, mouth=(319, 318), smile=1.15,
    head=[ring(320, 258, 128), area((60, -5), (600, -5), (600, 300), (500, 384), (384, 384), (384, 300), (258, 300), (258, 384), (200, 384), (60, 320))],
    collar=[area((255, 370), (386, 370), (396, 405), (375, 432), (352, 434), (290, 434), (275, 431), (248, 405))],
    sleeve=Sleeve("#fa823b", "#d25d3a", "#fba75f", "#fa823b", wide=44),
    torso=torso("#fa823b", "#d25d3a", M,
        opening("#f8d2b5", M, 30, 44), flat("M232 560H308L314 820H226Z", "#fce24c"), stroke("M231 560H309", 6, M),
        stroke("M196 590L176 650M346 590L366 650", 6, M), wide=6),
)  # fmt: skip

R = "#07080a"
ROCA = Puppet(
    "roca", chin=(333, 393), size=0.96, mouth=(339, 336), smile=0.9,
    head=[ring(333, 227, 168), area((110, -10), (550, -10), (550, 150), (505, 215), (160, 215), (110, 190))],
    collar=[area((290, 404), (385, 404), (389, 440), (384, 478), (340, 490), (293, 474), (290, 440))],
    sleeve=Sleeve("#6b4c3f", "#4b352d", "#80604f", "#5a4035", wide=40),
    torso=torso("#6b4c3f", "#4b352d", R,
        outlined("M214 440L262 640H280L328 440Z", "#e0dad6", LINE - 1, R),
        stroke("M271 500V560", 3, R), disc(271, 520, 4, "#e0dad6", 2.6, R), disc(271, 556, 4, "#e0dad6", 2.6, R),
        outlined("M206 440L258 640V820H272V640L222 440Z", "#80604f", LINE - 2, R), outlined("M336 440L284 640V820H272V640L320 440Z", "#80604f", LINE - 2, R),
        disc(271, 664, 6, "#2e1e17", 3, R), stroke("M172 640H226M318 640H372", 5, R)),
    moving=("moustache",),
)  # fmt: skip

N = "#280e25"
NOVATO = Puppet(
    "novato", chin=(329, 387), size=1.2, mouth=(327, 321), smile=1,
    head=[ring(329, 259, 129), area((180, -10), (475, -10), (475, 252), (180, 252))],
    collar=[area((216, 358), (444, 358), (446, 420), (400, 432), (330, 432), (260, 432), (214, 420))],
    sleeve=Sleeve("#5fb68d", "#478d75", "#83cea8", "#5fb68d", wide=43),
    torso=torso("#5fb68d", "#478d75", N,
        stroke("M236 458V556M306 458V530", 11, N), stroke("M236 458V554M306 458V528", 5, "#a9d2cb"),
        outlined("M206 604H338L360 690V820H184V690Z", "#54a680", LINE - 1, N), wide=6),
)  # fmt: skip

K = "#07080a"
CALCULADORA = Puppet(
    "calculadora", chin=(337, 387), size=1.06, mouth=(339, 329), smile=0.95,
    head=[ring(337, 240, 150), area((100, -5), (560, -5), (560, 356), (100, 356))],
    collar=[area((198, 386), (472, 386), (474, 484), (412, 486), (340, 484), (250, 489), (198, 486))],
    sleeve=Sleeve("#8d8497", "#5b566a", "#a59db0", "#5b566a", wide=40),
    torso=torso("#8d8497", "#5b566a", K,
        flat("M224 440H320L312 504H232Z", "#211f25"),
        stroke("M271 500V820", 9, K), stroke("M271 500V820", 3, "#7d4ca0"),
        stroke("M190 500V570M352 500V570", 9, K), stroke("M190 500V570M352 500V570", 4, "#7d4ca0"),
        outlined("M182 640L236 610V760H170ZM360 640L306 610V760H372Z", "#7f768a", LINE - 2, K)),
)  # fmt: skip

F = "#2c0a23"
FANFARRON = Puppet(
    "fanfarron", chin=(329, 375), size=1.18, mouth=(329, 314), smile=1.1,
    head=[ring(329, 243, 132)],
    hat=[area((70, -5), (590, -5), (590, 262), (70, 262))],
    lining=ellipse(329, 243, 131, 131, "#4a150f"), rim=ellipse(329, 243, 128.5, 128.5, "none", 'stroke="#2c0a23" stroke-width="6"'),
    collar=[area((232, 372), (395, 372), (395, 332), (462, 332), (462, 405), (430, 408), (425, 432), (350, 432), (285, 444), (258, 446), (232, 425))],
    sleeve=Sleeve("#f97d34", "#d15735", "#fba45c", "#f97d34", wide=43),
    torso=torso("#433a38", "#2f2827", F,
        opening("#fafdff", F, 62, 34, 450), flat("M296 450H332L304 820H290Z", "#d3cee6"),
        stroke("M271 520V820", 3.4, F), disc(271, 560, 4.4, "#d19a2a", 2.4, F), disc(271, 610, 4.4, "#d19a2a", 2.4, F), disc(271, 660, 4.4, "#d19a2a", 2.4, F),
        stroke("M176 640H222M320 640H366", 5, "#5d5250")),
)  # fmt: skip

B = "#2c2c2c"
CABULERA = Puppet(
    "cabulera", chin=(331, 420), size=1.2, mouth=(330, 362), smile=0.95,
    head=[ring(331, 292, 129), area((120, 60), (540, 60), (540, 340), (480, 418), (425, 418), (425, 330), (235, 330), (235, 418), (170, 418), (120, 340))],
    collar=[area((284, 415), (376, 415), (380, 440), (377, 498), (283, 498), (280, 440))],
    sleeve=Sleeve("#3b69b1", "#2f5294", "#6690cc", "#3b69b1", short=True, wide=40),
    torso=torso("#3b69b1", "#2f5294", B,
        opening("#fbecdf", B, 54, 62), outlined("M213 499C250 512 292 512 329 499L334 820H206Z", "#f7f0dd", LINE - 1.5, B),
        stroke("M206 446L196 820M334 446L346 820", 4, "#2f5294")),
    neck=box(248, 392, 46, 80, "#fbecdf", 6, 0, B),
)  # fmt: skip

S = "#252727"
SOMBRA = Puppet(
    "sombra", chin=(330, 419), size=1.1, mouth=(330, 365), smile=0.9,
    head=[ring(330, 285, 141), area((95, 50), (565, 50), (565, 288), (95, 288)), area((160, 280), (500, 280), (500, 345), (160, 345))],
    collar=[area((216, 398), (444, 398), (442, 446), (418, 480), (414, 500), (300, 500), (244, 500), (242, 480), (218, 446))],
    sleeve=Sleeve("#757776", "#585a5d", "#919393", "#585a5d", wide=39),
    torso=torso("#757776", "#585a5d", S,
        opening("#3a3b3c", S, 40, 32), outlined("M256 470H284L292 640L270 676L248 640Z", "#992531", LINE - 2, S),
        flat("M272 470H284L292 640L272 670Z", "#74212a"),
        outlined("M150 636H232V676H150ZM310 636H393V676H310Z", "#585a5d", LINE - 2, S), disc(196, 580, 7, "#3a3b3c", 3, S), disc(346, 580, 7, "#3a3b3c", 3, S)),
)  # fmt: skip

Z = "#262626"
CAZADORA = Puppet(
    "cazadora", chin=(330, 374), size=1.24, mouth=(330, 319), smile=0.95,
    head=[ring(330, 250, 123), area((140, 50), (500, 50), (500, 342), (425, 342), (330, 300), (240, 342), (240, 386), (140, 386)), area((385, 330), (495, 330), (495, 442), (455, 442), (428, 400), (385, 368))],
    collar=[area((228, 385), (262, 358), (398, 358), (432, 395), (432, 450), (378, 486), (292, 486), (285, 455), (228, 452))],
    sleeve=Sleeve("#87353f", "#6e2d37", "#aa5962", "#6e2d37", wide=41),
    torso=torso("#87353f", "#6e2d37", Z,
        opening("#3a3b39", Z, 46, 44), stroke("M228 540L226 820M312 540L314 820", 7, "#8e8e90"), stroke("M222 540L220 820M318 540L320 820", 3, Z),
        stroke("M168 640L200 610M372 640L340 610", 6, Z)),
)  # fmt: skip

V = "#232325"
VOLTIO = Puppet(
    "voltio", chin=(330, 375), size=1.3, mouth=(330, 322), smile=0.85,
    head=[ring(330, 262, 113), area((185, 40), (480, 40), (480, 310), (185, 310))],
    collar=[area((240, 350), (420, 350), (420, 402), (380, 450), (372, 462), (290, 462), (240, 402))],
    sleeve=Sleeve("#37393b", "#2b2b30", "#5c6062", "#c83679", wide=40),
    torso=torso("#37393b", "#2b2b30", V,
        flat("M240 440H298V519L270 592L240 519Z", "#2a2c3c"), stroke("M241 518L270 592L298 518M270 592V820", 12, V), stroke("M241 518L270 592L298 518M270 592V820", 6, "#8d8f90"),
        stroke("M152 510L200 536V600L176 626V820M388 510L340 536V600L366 626V820", 5, "#21d4ec"),
        disc(200, 536, 6, "#21d4ec"), disc(340, 536, 6, "#21d4ec")),
)  # fmt: skip

ALL = {
    p.id: p
    for p in (MANIACA, ROCA, NOVATO, CALCULADORA, FANFARRON, CABULERA, SOMBRA, CAZADORA, VOLTIO)
}
__all__ = ["ALL", "ellipse"]
