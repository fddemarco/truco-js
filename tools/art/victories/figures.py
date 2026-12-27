"""The nine figures: where each portrait is cut, its expression, and the clothes that its cards and
its hands hid. (Tiburón's portrait is a drawing of parts: his is in `tiburon.py`.)

A patch goes on with the lines and the inks of the clothes around it, so its edges must fall on a
line or inside a flat colour of its own: there they are not seen."""

# ruff: noqa: E501

from cast.kit import C, curve, ellipse

from victories.figure import Figure
from victories.kit import disc, flat, outlined, poly, stroke


def line(d: str, width: float, colour: str) -> str:
    """A line with straight ends, to go on from one of the portrait's."""
    return stroke(d, width, colour).replace('linecap="round"', 'linecap="butt"')


def cord(d: str, width: float, colour: str, edge: float, ink: str) -> str:
    """A band of colour between two lines: a zip, a cord."""
    return line(d, width + 2 * edge, ink) + line(d, width, colour)


def mirrored(axis: float, markup: str) -> str:
    return markup + f'<g transform="matrix(-1 0 0 1 {2 * axis} 0)">{markup}</g>'


def maniaca() -> str:
    """The jacket is open at the neck and closes with a zip."""
    ink, jacket = "#2c0924", "#fa823b"
    side = "".join(
        [
            flat(poly([(262, 466), (227, 466), (219, 463), (214, 470), (186, 477), (174, 490), (178, 524), (178, 538), (168, 553), (168, 620), (262, 620)]), jacket),
            line("M162 551C167 562 167 574 170 588C173 600 180 610 188 616", 6, ink),
        ]
    )  # fmt: skip
    return "".join(
        [
            mirrored(256, side),
            flat("M235 452H277C273 476 266 496 256 512C246 496 239 476 235 452Z", "#f8d2b5"),
            line("M256.3 446V506", 12.6, ink),
            line("M232.6 446C236 474 244 496 256.3 513C268 496 276 474 279.6 446", 7, ink),
            line("M256 510V620", 6.4, ink),
            flat("M259 530C267 550 269 580 268 620H259Z", "#d25d3a"),
            outlined("M251 516H261L262.6 534H249.4Z", "#f8dc4a", 4, ink),
        ]
    )  # fmt: skip


def roca() -> str:
    """The shirt's buttons go on down to where the cardigan closes; the mate stays."""
    ink, wool, dark, shirt = "#07080a", "#6b4c3f", "#4b352d", "#e0dad6"
    ribs = "".join(
        f"M{199 + i * 6.6} {522 + i * 17}L{216 + i * 6.6} {514 + i * 17}" for i in range(5)
    )
    return "".join(
        [
            flat(poly([(196, 506), (166, 520), (180, 566), (178, 578), (170, 594), (170, 690), (356, 690), (350, 580), (336, 560), (334, 522), (312, 510)]), wool),
            mirrored(267, stroke(ribs, 3.2, dark)),
            flat("M223 497H311C303 540 288 584 267 622C246 584 231 540 223 497Z", shirt),
            flat("M311 492C303 540 288 584 267 622L264 612C282 578 296 536 304 500Z", "#b5adad"),
            line("M257.4 490L261 612M279.6 494L274 612", 4.2, ink),
            *(ellipse(268.4, y, 4.8, 5.8, shirt, f'stroke="{ink}" stroke-width="2.6"') for y in (501, 534, 567)),
            line("M189 494C197 546 222 596 244 632V690M343.4 494C336 546 312 596 290 632V690", 5, ink),
            line("M221 492C229 540 246 586 267 624C288 586 305 540 313 492", 8, ink),
            line("M267 620V690", 6, ink),
            # The side of the mate that the cards covered.
            flat(curve([(342, 526, C), (334, 545), (333, 566), (341, 588), (356, 600, C), (372, 600, C), (366, 526, C)]), dark),
            stroke("M339 504L337 514M340 524C332 542 330 566 338 586C343 596 352 601 364 602", 6.4, ink),
        ]
    )  # fmt: skip


def novato() -> str:
    """The hoodie, and its two cords hanging."""
    ink, wool = "#280e25", "#5fb68d"
    side = "".join(
        [
            flat(poly([(262, 450), (215, 452), (212, 460), (184, 468), (172, 478), (172, 528), (164, 546), (164, 620), (262, 620)]), wool),
            line("M158 545C163 556 162 570 165 584C168 598 176 606 186 612", 6, ink),
        ]
    )  # fmt: skip
    return "".join(
        [
            mirrored(256, side),
            flat("M230 444H282V456C266 461 246 461 230 456Z", "#478d75"),
            line("M230 443C246 449 266 449 282 443", 5.4, ink),
            cord("M227.6 440C228 490 231 540 232 620", 6, "#a9d2cb", 4.4, ink),
            cord("M284.4 440C284 490 282 540 281 620", 6, "#a9d2cb", 4.4, ink),
        ]
    )  # fmt: skip


def calculadora() -> str:
    """The hoodie is open over a dark shirt, with its cords at the sides."""
    ink, wool, dark = "#07080a", "#8d8497", "#5b566a"
    return "".join(
        [
            flat(poly([(210, 508), (164, 526), (170, 566), (164, 600), (164, 690), (346, 690), (346, 526), (336, 518), (318, 516), (306, 510)]), wool),
            flat("M209 512C218 556 230 610 236 690H214C214 620 214 566 209 512ZM307 512C296 556 284 610 278 690H300C300 620 302 566 307 512Z", dark),
            flat("M210 503H304C296 552 284 606 278 690H236C230 606 218 552 210 503Z", "#211f25"),
            line("M207 503C217 552 230 606 236 690M307 503C297 552 284 606 278 690", 7.4, ink),
            stroke("M177.5 500V584", 14, ink),
            stroke("M177.5 500V584", 6, "#7d4ca0"),
        ]
    )  # fmt: skip


def fanfarron() -> str:
    """The vest is open over a white shirt."""
    ink, vest, light = "#2c0a23", "#433a38", "#5d5250"
    side = "".join(
        [
            flat(poly([(214, 460), (190, 464), (180, 478), (172, 491), (178, 506), (163, 526), (163, 620), (222, 620), (222, 470)]), vest),
            flat("M168 486L175 483C190 500 204 514 214 530V547C200 526 184 506 168 486Z", light),
            line("M164 488C180 508 198 530 218 554", 7, ink),
            line("M156 545C161 556 160 572 163 586C166 598 174 606 184 611", 6, ink),
        ]
    )  # fmt: skip
    return "".join(
        [
            mirrored(254, side),
            flat("M211 456H297C292 490 289 540 288 620H220C219 540 216 490 211 456Z", "#fafdff"),
            flat("M211 456H297L294 474C270 484 238 482 214 472ZM294 470C290 500 288 550 288 620H274C274 560 276 510 280 470Z", "#d3cee6"),
            line("M207 455C213 490 219 540 220 620M301 455C295 490 289 540 288 620", 8, ink),
            line("M254 478V620", 4.4, ink),
            *(disc(254, y, 4.6, "#d19a2a", 2.8, ink) for y in (502, 532, 562)),
            line("M212 452C240 457 268 457 296 452", 7, ink),
        ]
    )  # fmt: skip


def cabulera() -> str:
    """The top, and the cardigan's ribbed edges."""
    ink, wool, dark = "#2c2c2c", "#3b69b1", "#2f5294"
    side = "".join(
        [
            flat(poly([(468, 800), (440, 804), (412, 812), (426, 876), (408, 900), (408, 960), (470, 960)]), wool),
            stroke("M447 825L463 820M448 853L464 848M449 881L465 876M449 909L465 904", 4, dark),
            line("M441.2 790C444 812 445 850 445 980", 3.8, ink),
        ]
    )  # fmt: skip
    return "".join(
        [
            mirrored(512, side),
            flat("M466 778H558V980H468Z", "#f7f0dd"),
            flat("M463 779L468.6 777C476 830 479 900 479 980H466ZM561 779L555.4 777C548 830 545 900 545 980H558Z", "#d9c7b2"),
            line("M459.6 772C465 818 468 890 469 980M564.4 772C559 818 556 890 555 980", 8.4, ink),
        ]
    )  # fmt: skip


def sombra() -> str:
    """The tie goes on down between the lapels."""
    ink, coat = "#252727", "#757776"
    side = "".join(
        [
            flat(poly([(462, 778), (450, 786), (416, 798), (420, 830), (432, 858), (418, 858), (402, 884), (402, 980), (466, 980)]), coat),
            flat(poly([(402, 849), (411, 849), (464, 942), (464, 968)]), "#585a5d"),
            flat(poly([(417, 841), (422, 841), (464, 920), (464, 936)]), "#919393"),
            line("M413.6 840L462 938", 9.4, ink),
        ]
    )  # fmt: skip
    return "".join(
        [
            mirrored(512, side),
            flat("M464 767H560V980H466Z", "#3a3b3c"),
            line("M456.5 760C460 820 463 900 463 980M567.5 760C564 820 561 900 561 980", 10.6, ink),
            outlined("M502.6 744H521.4L537 980H487Z", "#992531", 9, ink),
            flat("M512 748H517.4L532 980H512Z", "#74212a"),
        ]
    )  # fmt: skip


def cazadora() -> str:
    """The jacket is open over a dark shirt, with its zip at both sides."""
    ink, leather = "#262626", "#87353f"
    return "".join(
        [
            flat(poly([(455, 768), (446, 773), (406, 788), (408, 806), (420, 832), (424, 846), (402, 874), (396, 980), (628, 980), (622, 874), (598, 846), (602, 830), (608, 802), (606, 786), (570, 768)]), leather),
            flat("M462 757H562V980H462Z", "#3a3b39"),
            cord("M457 754C460 776 460.6 810 460 980", 5.4, "#8e8e90", 6, ink),
            cord("M565 754C563 776 563.4 810 564 980", 5.4, "#8e8e90", 6, ink),
        ]
    )  # fmt: skip


def voltio() -> str:
    """The two sides of the zip meet, and it goes down the middle."""
    ink, jacket, cyan = "#232325", "#37393b", "#21d4ec"
    return "".join(
        [
            flat(poly([(450, 734), (444, 744), (424, 749), (412, 760), (418, 790), (426, 816), (407, 846), (407, 980), (617, 980), (617, 846), (596, 816), (608, 776), (581, 758), (578, 742), (548, 722), (478, 722)]), jacket),
            flat("M488 700H538L513 802Z", "#2a2c3c"),
            cord("M478 711C486 748 498 782 512.5 810M547 711C539 748 527 782 512.5 810", 8.6, "#8d8f90", 5.4, ink),
            cord("M512.5 800V980", 8, "#8d8f90", 5, ink),
            flat("M505 790L512.5 806L520 790L516.6 812H508.4Z", "#8d8f90"),
            line("M432 736L436.6 754L437 787", 5.4, cyan),
            disc(437, 791, 5.4, jacket, 5.2, cyan),
            line("M406 826L408 846L409 980M617.6 826L616.4 846L615 980", 5.4, cyan),
        ]
    )  # fmt: skip


MANIACA = Figure(
    "maniaca", chin=(256, 402), face=(256, 280, 130), neck=78, edge=552, size=1.55, patch=maniaca,
    mouth="laugh", mouth_at=(254, 342), smile=0.98, brows=12,
)  # fmt: skip
ROCA = Figure(
    "roca", chin=(264, 403), face=(258, 215, 182), neck=50, edge=610, size=1.33, patch=roca, brow=11,
)  # fmt: skip
NOVATO = Figure(
    "novato", chin=(256, 388), face=(256, 260, 135), neck=80, edge=546, size=1.5, patch=novato, over="scarf-worn",
    eyes="wide", mouth="gape", mouth_at=(254, 322), smile=0.9, brows=15,
)  # fmt: skip
CALCULADORA = Figure(
    "calculadora", chin=(262, 400), face=(262, 240, 160), neck=70, edge=590, size=1.38, patch=calculadora,
    mouth="grin", brow=15,
)  # fmt: skip
FANFARRON = Figure(
    "fanfarron", chin=(254, 388), face=(254, 253, 137), neck=78, edge=546, size=1.42, patch=fanfarron,
    mouth="laugh", mouth_at=(253.5, 328), smile=0.97, brows=9,
)  # fmt: skip
CABULERA = Figure(
    "cabulera", chin=(512, 654), face=(512, 460, 200), neck=90, edge=880, size=1.08, patch=cabulera,
    eyes="shut", mouth="laugh", mouth_at=(512, 562), smile=1.23,
)  # fmt: skip
SOMBRA = Figure(
    "sombra", chin=(512, 650), face=(512, 450, 210), neck=80, edge=868, size=1.05, patch=sombra,
)  # fmt: skip
CAZADORA = Figure(
    "cazadora", chin=(512, 576), face=(512, 390, 185), neck=125, edge=862, size=1.08, patch=cazadora,
    eyes="wink", mouth="grin", brow=11,
)  # fmt: skip
VOLTIO = Figure(
    "voltio", chin=(512, 566), face=(512, 400, 175), neck=90, edge=840, size=1.08, patch=voltio,
    eyes="wink", mouth="grin", brow=12,
)  # fmt: skip

ALL = {
    f.id: f
    for f in (MANIACA, ROCA, NOVATO, CALCULADORA, FANFARRON, CABULERA, SOMBRA, CAZADORA, VOLTIO)
}
