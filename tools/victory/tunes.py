"""Each avatar's tune and noises, at the times of its scene's `cues`.

A tune goes on `tune`, which steps back while the word is said, and the noises of what is seen on
`foley`, which doesn't.
"""

import numpy as np
from instruments import (
    RATE,
    Mix,
    bell,
    blast,
    brass,
    claps,
    crunch,
    cymbal,
    ends,
    hat,
    kick,
    laser,
    loud,
    marimba,
    musicbox,
    noise,
    note,
    pluck,
    pulse,
    score,
    seconds,
    snap,
    snare,
    sweep,
    tom,
    twang,
    upright,
    vibes,
    voiced,
    whistle,
    whoosh,
)

Rng = np.random.Generator


def tiburon(tune: Mix, foley: Mix, cues: dict, rng: Rng) -> None:
    """The sea, a double bass that walks with snapping fingers, and a bite on its last beat."""
    t = seconds(1.25)  # the sea comes up and goes down
    swell = np.interp(t, [0, 0.3, 0.42, 1.25], [0, 1, 0.9, 0]) ** 1.5
    foley.add(noise(1.25, 90, 1600, rng) * swell, cues["rise"], 0.5)
    foley.add(noise(1.25, 2500, 9000, rng) * swell**2, cues["rise"], 0.16)
    t = seconds(0.8)
    burst = np.minimum(1, t / 0.01) * np.exp(-t / 0.13)
    foley.add(noise(0.8, 500, 7000, rng) * burst, cues["surface"] + 0.1, 0.42)
    for _ in range(14):  # drops that fall back
        d = seconds(0.07)
        f = rng.uniform(700, 1900)
        drop = np.sin(2 * np.pi * (f * d + 3 * f * d**2)) * np.exp(-d / 0.018)
        at = cues["surface"] + rng.uniform(0.35, 1.0)
        foley.add(drop, at, rng.uniform(0.03, 0.09), rng.uniform(-0.8, 0.8))
    length = foley.track.shape[1] / RATE
    calm = 0.6 + 0.4 * np.sin(2 * np.pi * seconds(length) / 2.9)
    foley.add(noise(length, 80, 700, rng) * calm, 0, 0.035)

    # ten beats, from his face to the bite
    start = cues["title"]
    beat = (cues["bite"] - start) / 10
    walk = ("D2", "A2", "F2", "G2", "Ab2", "A2", "C3", "A2", "G2", "Eb2")
    for k, name in enumerate(walk):
        tune.add(upright(note(name), beat * 1.15, rng), start + k * beat, 0.5)
        if k % 2:
            tune.add(snap(rng), start + k * beat, 0.3, 0.35)
        brush = seconds(0.09)
        for late, gain in ((0, 0.05), (beat * 0.66, 0.035)):
            tick = noise(0.09, 5000, 12000, rng) * np.exp(-brush / 0.02)
            tune.add(tick, start + k * beat + late, gain, -0.35)
    for i, name in enumerate(("D4", "F4", "B4", "E5")):  # calm, and not quite to be trusted
        tune.add(vibes(note(name), 1.7), start + i * 0.018, 0.1, -0.3 + 0.2 * i)

    # three cards, each to its side and a little higher than the last
    for i, (at, side) in enumerate(zip(cues["flicks"], (-0.8, 0.8, 0), strict=True)):
        size = seconds(0.03)
        click = noise(0.03, 1800, 8000, rng) * np.exp(-size / 0.006)
        foley.add(click, at + 0.09, 0.4, side * 0.3)
        fly = whoosh(0.4, 500 + 150 * i, 6000 + 900 * i, rng)
        foley.add(fly, at + 0.12, 0.34, np.linspace(0, side, len(fly)))
    for at in (0.06, 0.24):  # the knot of his tie
        foley.add(whoosh(0.15, 900, 5200, rng), cues["tie"] + at, 0.15, -0.1)
    foley.add(bell(0.9), cues["ting"], 0.2, 0.15)

    bite = cues["bite"]
    t = np.linspace(0, 1, int(0.34 * RATE))
    foley.add(noise(0.34, 150, 2600, rng) * t**3, bite - 0.34, 0.6)
    t = seconds(0.7)
    turns = 2 * np.pi * np.cumsum(34 + 90 * np.exp(-t / 0.05)) / RATE
    foley.add(np.sin(turns) * np.exp(-t / 0.19), bite, 0.95)
    for late in (0, 0.012, 0.027):  # teeth against teeth
        clack = noise(0.7, 700, 5200, rng) * np.exp(-t / 0.018)
        foley.add(clack, bite + late, 0.5, rng.uniform(-0.5, 0.5))
    foley.add(whoosh(0.5, 200, 2600, rng), cues["open"], 0.22)


def maniaca(tune: Mix, foley: Mix, cues: dict, rng: Rng) -> None:
    """A surf guitar in a hurry, a fuse that burns all along, and what was going to happen."""
    foley.add(blast(1.1, rng), 0.02, 0.75)
    foley.add(whoosh(0.3, 200, 5000, rng), cues["jump"], 0.3)
    start, end = cues["on"], cues["close"]
    fizz = noise(end - start, 3500, 12000, rng)
    crackle = 0.5 + 0.5 * (crunch(end - start, 90, rng) > 0.2)
    foley.add(fizz * crackle * np.linspace(0.5, 1, len(fizz)), start, 0.13, 0.2)

    beat = 60 / 178  # an eighth is half of it
    riff = score("E3 E3 G3 E3 A3 E3 Bb3 A3 E3 E3 G3 E3 B3 Bb3 A3 G3 E3 E3 G3 E3 A3 E3")
    at = start + 0.04
    for k, name in enumerate(riff):
        when = at + k * beat / 2
        if when > cues["throw"]:
            break
        tune.add(twang(note(name), beat * 0.62, rng), when, 0.36, -0.2)
        tune.add(hat(rng), when, 0.12, 0.4)
        if k % 4 == 0:
            tune.add(kick(), when, 0.6)
            tune.add(upright(note("E2"), beat, rng), when, 0.3)
        if k % 4 == 2:
            tune.add(snare(rng), when, 0.36, 0.1)
        if k % 8 == 5:
            tune.add(kick(), when, 0.4)
    for i, toss in enumerate(cues["tosses"]):  # up it goes, and a hand gets it
        side = (-0.4, 0.4, -0.4)[i]
        up = whistle(0.36, 500 + 90 * i, 1500 + 160 * i, 800)
        foley.add(up, toss, 0.12, np.linspace(side, -side, len(up)))
        foley.add(tom(150, 0.12), toss + 0.41, 0.35, -side)

    k = cues["throw"]  # a roll while it comes
    while k < cues["close"] - 0.02:
        tune.add(snare(rng, 0.09), k, 0.18 + 0.5 * (k - cues["throw"]))
        k += 0.052
    foley.add(whistle(0.44, 1900, 500), cues["throw"], 0.2)
    foley.add(blast(0.74, rng), cues["close"] - 0.02, 1.25)


def roca(tune: Mix, foley: Mix, cues: dict, rng: Rng) -> None:
    """A slow milonga for one guitar, the wind, a mate, and a hornero that takes him for a post."""
    length = foley.track.shape[1] / RATE
    gust = 0.6 + 0.4 * np.sin(2 * np.pi * seconds(length) / 3.7 + 1)
    foley.add(noise(length, 150, 900, rng) * gust * ends(length, 0.6, 0.6), 0, 0.09, -0.2)

    beat = (cues["chirp"] - cues["on"]) / 7
    chords = (("D2", "F3", "A3", "D4"), ("A2", "G3", "C#4", "E4"), ("D2", "F3", "A3", "D4"))
    melody = {0: "A4", 3: "F4", 4: "E4", 6: "G4", 8: "C#4", 11: "E4", 12: "D4"}
    for k in range(16):  # eighths, in threes, threes and twos
        at = cues["on"] + k * beat / 2
        low, *high = chords[min(2, k // 8 + (k >= 12))]
        if k % 8 in (0, 3, 6):
            tune.add(pluck(note(low), 1.5, rng, 0.5), at, 0.5, -0.1)
        elif k < 14:
            string = high[(k * 2) % 3]
            tune.add(pluck(note(string), 0.9, rng, 0.42), at, 0.2, 0.15)
        if k in melody:
            tune.add(pluck(note(melody[k]), 1.3, rng, 0.3), at + 0.01, 0.34, 0.05)
    for i, name in enumerate(("D2", "A2", "D3", "F3", "A3", "D4")):  # and the chord it ends on
        tune.add(pluck(note(name), 1.4, rng, 0.45), cues["chirp"] + 0.25 + i * 0.028, 0.26)

    # the last of the mate is always heard
    sip = cues["lower"] - cues["sip"] - 0.12
    t = seconds(sip)
    gurgle = 0.35 + 0.65 * (np.sin(sweep(sip, 13, 26)) > -0.2)
    slurp = noise(sip, 700, 2600, rng) * gurgle * np.minimum(1, t / 0.2)
    foley.add(loud(slurp) * ends(sip, 0.03, 0.04), cues["sip"] + 0.05, 0.3, 0.1)
    wood = marimba(210, 0.2)
    foley.add(wood, cues["perch"] + 0.18, 0.2, 0.2)
    for k in range(6):  # wings
        flap = whoosh(0.075, 250, 2200, rng)
        foley.add(flap, cues["perch"] - 0.42 + k * 0.075, 0.13 + 0.02 * k, 0.6 - 0.1 * k)
    for k in range(7):  # and its song, that falls and hurries
        at = cues["chirp"] + 0.02 + 0.5 * (1 - (1 - k / 7) ** 1.5)
        chirp = whistle(0.055, 3900 - 120 * k, 3100 - 120 * k)
        foley.add(chirp, at, 0.13, 0.25)


def novato(tune: Mix, foley: Mix, cues: dict, rng: Rng) -> None:
    """A drum roll for somebody else, his nerves in pizzicato, a small fanfare, and the floor."""
    foley.add(whoosh(0.42, 150, 2400, rng), 0, 0.3)
    foley.add(whoosh(0.5, 150, 2400, rng), cues["on"], 0.24)
    at = cues["on"] - 0.05
    while at < cues["found"]:
        level = 0.1 + 0.28 * (at - cues["on"] + 0.05) / (cues["found"] - cues["on"])
        tune.add(snare(rng, 0.1), at, level * rng.uniform(0.8, 1.1))
        at += 0.043
    tune.add(cymbal(rng, 0.9), cues["found"], 0.22)
    tune.add(kick(), cues["found"], 0.6)
    foley.add(tom(320, 0.1), cues["found"] - 0.02, 0.4)  # the lamp's switch
    tiptoe = zip(("E3", "G3", "Bb3", "G3", "C#4"), (0.25, 0.42, 0.52, 0.69, 0.8), strict=True)
    for name, late in tiptoe:  # is it me?
        tune.add(pluck(note(name), 0.16, rng, 0.6), cues["found"] + late, 0.42, -0.1)
        tune.add(marimba(note(name) * 2, 0.2), cues["found"] + late, 0.16, 0.1)

    bang = cues["bang"]
    for late, side in ((0, -0.8), (0.07, 0.8)):  # two party poppers
        t = seconds(0.25)
        pop = noise(0.25, 400, 8000, rng) * np.exp(-t / 0.02) + tom(240, 0.25)
        foley.add(loud(pop), bang + late, 0.6, side)
    for i, (late, long) in enumerate(((0, 0.1), (0.12, 0.1), (0.24, 0.85))):  # ta-ta-taaa
        for name in ("C4", "E4", "G4") if i < 2 else ("C4", "E4", "G4", "C5"):
            tune.add(brass(note(name) * (1 + 0.004 * i), long), bang + 0.03 + late, 0.13)
        tune.add(snare(rng), bang + 0.03 + late, 0.16)
    tune.add(cymbal(rng, 1.3), bang + 0.27, 0.16, 0.3)
    for k in range(9):  # paper that falls
        tick = musicbox(note("C6") * 2 ** (rng.integers(0, 12) / 12), 0.3)
        foley.add(tick, bang + 0.3 + k * 0.1, 0.035, rng.uniform(-0.8, 0.8))

    foley.add(whistle(cues["thud"] - cues["faint"], 1500, 1250, 260), cues["faint"], 0.22)
    for name, late in (("G3", 0), ("F#3", 0.15), ("F3", 0.3)):
        tune.add(brass(note(name), 0.14, 0), cues["faint"] + late, 0.12)
    foley.add(blast(0.35, rng), cues["thud"], 0.55)
    foley.add(tom(70, 0.4), cues["thud"], 0.8)
    foley.add(whoosh(0.4, 150, 2400, rng), cues["thud"] + 0.1, 0.26)
    foley.add(whoosh(0.5, 150, 2400, rng), cues["open"], 0.2)


def calculadora(tune: Mix, foley: Mix, cues: dict, rng: Rng) -> None:
    """A sequence that adds up, note by note, to its right answer."""
    foley.add(whoosh(0.3, 400, 6000, rng), 0.02, 0.26)
    foley.add(whoosh(0.34, 400, 6000, rng), cues["on"], 0.2)
    sums = cues["sums"]
    step = (cues["push"] - sums) / 12
    row = score("A3 C4 E4 G4 B3 D4 F#4 A4 C4 E4 G4 B4")
    for k, name in enumerate(row):
        at = sums + k * step
        tune.add(marimba(note(name)), at, 0.32, -0.5 if k % 2 else 0.5)
        tune.add(pulse(0.05, note(name) * 4, width=0.25), at, 0.035 + 0.003 * k)
        tune.add(hat(rng, 0.008), at, 0.1)
        tune.add(hat(rng, 0.006), at + step / 2, 0.05)
        if k % 4 == 0:
            tune.add(kick(), at, 0.42)
            tune.add(pulse(step * 3, note(name) / 2, width=0.3), at, 0.1)
    foley.add(pluck(1200, 0.08, rng), cues["push"] + 0.12, 0.2)  # the glasses, up her nose
    foley.add(bell(1.1), cues["ting"], 0.26, 0.2)
    for i, name in enumerate(("A2", "E3", "B3", "C4", "G4")):  # and rests
        tune.add(vibes(note(name), 1.8), cues["line"] - 0.02 + i * 0.012, 0.15, -0.4 + 0.2 * i)
    tune.add(kick(), cues["line"], 0.5)
    for k in range(6):
        tune.add(hat(rng, 0.008), cues["line"] + 0.17 * k, 0.07)
    for i, name in enumerate(("E5", "A5")):
        foley.add(musicbox(note(name)), cues["total"] + i * 0.08, 0.24, 0.5)
    foley.add(whoosh(0.32, 400, 6000, rng), cues["close"] - 0.3, 0.26)
    foley.add(tom(110, 0.2), cues["close"], 0.4)
    foley.add(whoosh(0.4, 400, 6000, rng), cues["open"], 0.16)


def fanfarron(tune: Mix, foley: Mix, cues: dict, rng: Rng) -> None:
    """His own fanfare, his own applause and his own hat."""
    foley.add(whoosh(0.35, 200, 3500, rng), 0.02, 0.3)
    start = cues["on"]
    tune.add(cymbal(rng, 1.2), start, 0.2)
    call = (("G4", 0, 0.1), ("G4", 0.13, 0.1), ("G4", 0.26, 0.1), ("C5", 0.39, 0.34))
    call += (("G4", 0.78, 0.12), ("C5", 0.92, 0.12), ("E5", 1.06, 0.62))
    for name, late, long in call:
        for part, gain in ((1, 0.24), (0.75, 0.13), (0.5, 0.15)):
            tune.add(brass(note(name) * part, long), start + late, gain, 0.2 - 0.4 * part)
        tune.add(snare(rng), start + late, 0.2)
        if long > 0.3:
            tune.add(kick(), start + late, 0.55)
    for k in range(6):  # while the hat is in the air
        tune.add(snare(rng, 0.09), cues["land"] - 0.36 + k * 0.06, 0.1 + 0.03 * k)

    up = whistle(0.5, 420, 1300)
    foley.add(up, cues["toss"], 0.12, 0.2)
    for k in range(5):
        foley.add(whoosh(0.12, 400, 3000, rng), cues["toss"] + 0.05 + k * 0.2, 0.12)
    foley.add(whistle(0.35, 1300, 520), cues["land"] - 0.36, 0.12, 0.2)
    foley.add(tom(170, 0.2), cues["land"], 0.55)

    line = cues["line"]
    tune.add(cymbal(rng, 1.6), line - 0.06, 0.26)
    tune.add(kick(), line - 0.06, 0.7)
    for name in ("C3", "G3", "C4", "E4", "G4"):
        tune.add(brass(note(name), 0.9), line - 0.06, 0.13)
    crowd = claps(cues["open"] - line + 0.4, rng, 34)
    swell = np.interp(np.linspace(0, 1, len(crowd)), [0, 0.3, 0.8, 1], [0.1, 0.8, 1, 0])
    foley.add(crowd * swell, line - 0.05, 0.3)
    cheer = noise(1.7, 500, 1900, rng) * np.sin(np.linspace(0, np.pi, int(1.7 * RATE)))
    foley.add(cheer, line + 0.1, 0.07)
    for i, name in enumerate(("G4", "A4", "B4", "C5")):  # and one more bar, of course
        tune.add(brass(note(name), 0.11 if i < 3 else 0.45), cues["throw"] - 0.42 + i * 0.13, 0.22)
    foley.add(whoosh(0.45, 200, 4500, rng), cues["throw"] + 0.02, 0.5)
    foley.add(tom(90, 0.3), cues["close"], 0.75)


def cabulera(tune: Mix, foley: Mix, cues: dict, rng: Rng) -> None:
    """A music box, a wheel of fortune that slows down, a coin, and a black cat that passes by."""
    foley.add(whoosh(0.35, 500, 5000, rng), 0.02, 0.24)
    at, gap = cues["on"], 0.055  # the wheel's pegs
    while at < cues["peek"]:
        foley.add(marimba(980, 0.05), at, 0.12, -0.2)
        at += gap
        gap *= 1.09
    beat = (cues["line"] - cues["on"]) / 9
    waltz = score("E5 G5 B5 D6 B5 G5 A5 F#5 D5")
    for k, name in enumerate(waltz):
        when = cues["on"] + k * beat
        tune.add(musicbox(note(name)), when, 0.3, 0.25)
        low = ("E4", "B4", "G4", "G4", "D5", "B4", "D4", "A4", "F#4")[k]
        tune.add(musicbox(note(low)), when, 0.16 if k % 3 else 0.24, -0.25)
    flight = cues["catch"] - cues["flip"]
    t = seconds(flight)  # it rings as it turns
    ring = np.sin(2 * np.pi * 4186 * t) + 0.6 * np.sin(2 * np.pi * 6270 * t)
    ring *= np.exp(-t / 0.5) * (0.55 + 0.45 * np.sin(sweep(flight, 30, 22)))
    foley.add(loud(ring) * ends(flight, 0.002), cues["flip"], 0.2, 0.3)
    foley.add(pluck(2100, 0.05, rng), cues["flip"], 0.25, 0.3)
    slap = noise(0.1, 600, 4500, rng) * np.exp(-seconds(0.1) / 0.012)
    foley.add(slap, cues["catch"], 0.5, 0.2)

    line = cues["line"]
    for i, name in enumerate(score("C5 E5 G5 B5 E6 G6 B6")):  # luck, that pours
        tune.add(musicbox(note(name), 1.5), line - 0.05 + i * 0.045, 0.24, -0.6 + 0.2 * i)
    for _ in range(16):
        drop = musicbox(note("C6") * 2 ** (rng.choice([0, 2, 4, 7, 9, 12]) / 12), 0.4)
        foley.add(drop, line + rng.uniform(0.2, 1.5), 0.05, rng.uniform(-0.9, 0.9))
    for k, name in enumerate(("E4", "C5", "E5", "D4", "B4", "D5")):
        tune.add(musicbox(note(name)), line + 0.42 + k * beat, 0.2, 0)
    meow = voiced(
        0.5, (520, 760, 700, 430), [((500, 1100, 1000, 500), 1), ((2300, 1500, 1200, 900), 0.6)]
    )
    foley.add(meow * ends(0.5, 0.06, 0.2), line + 1.0, 0.13, 0.3)
    foley.add(whoosh(0.35, 500, 5000, rng), cues["close"] - 0.3, 0.24)
    foley.add(musicbox(note("E6"), 0.7), cues["close"], 0.2)


def sombra(tune: Mix, foley: Mix, cues: dict, rng: Rng) -> None:
    """Rain, a clock, two notes of a double bass, and nothing else."""
    length = foley.track.shape[1] / RATE
    rain = noise(length, 900, 7000, rng) * ends(length, 0.7, 0.7)
    foley.add(rain, 0, 0.055)
    for _ in range(26):
        t = seconds(0.03)
        f = rng.uniform(900, 2600)
        drop = np.sin(2 * np.pi * f * t) * np.exp(-t / 0.006)
        foley.add(drop, rng.uniform(0.4, length - 0.4), 0.05, rng.uniform(-0.9, 0.9))
    for start in (0.0, cues["open"]):  # the blinds, slat after slat
        for k in range(12):
            slat = noise(0.04, 1500, 6500, rng) * np.exp(-seconds(0.04) / 0.006)
            foley.add(slat, start + 0.03 + k * 0.03, 0.2 + 0.01 * k, -0.4 + 0.07 * k)
    tune.add(upright(note("D2"), 1.8, rng), cues["stare"], 0.6)
    tune.add(vibes(note("Eb4"), 1.6), cues["stare"] + 0.02, 0.07, 0.4)
    for k in range(5):
        at = cues["strike"] + 0.45 + k * 0.5
        if at < cues["line"] - 0.1 or at > cues["line"] + 0.9:
            foley.add(marimba(1500 if k % 2 else 1250, 0.06), at, 0.12, 0.5)

    t = seconds(0.5)  # the match
    scratch = noise(0.5, 2500, 9000, rng) * np.interp(t, [0, 0.03, 0.13, 0.16], [0, 1, 0.8, 0])
    flare = noise(0.5, 500, 4500, rng) * np.interp(t, [0.12, 0.17, 0.5], [0, 1, 0])
    foley.add(scratch + 0.8 * flare, cues["strike"] - 0.13, 0.42, -0.3)
    burn = cues["out"] - cues["strike"]
    crackle = noise(burn, 1200, 5000, rng) * (crunch(burn, 60, rng) > 0.75)
    foley.add(crackle, cues["strike"], 0.035, -0.3)
    t = seconds(0.3)
    foley.add(noise(0.3, 400, 3000, rng) * np.exp(-t / 0.07) * ends(0.3, 0.02), cues["out"], 0.25)
    for name, gain in (("D2", 0.6), ("A2", 0.25)):
        tune.add(upright(note(name), 1.2, rng), cues["out"] + 0.12, gain)


def cazadora(tune: Mix, foley: Mix, cues: dict, rng: Rng) -> None:
    """A western far from here: a low guitar at a gallop, and a ray gun that doesn't miss."""
    foley.add(whoosh(0.35, 200, 4500, rng), 0.02, 0.28)
    start, step = (cues["on"], 0.34 / 3)  # three steps to a beat, and a shot on every beat
    gallop = score("A2 A2 A2 C3 A2 A2 D3 A2 A2 E3 D3 C3 A2 A2 A2 G2 A2 A2 A2")
    first = cues["shots"][0] - 6 * step
    for k, name in enumerate(gallop):
        at = first + k * step
        if at < start - 0.05 or at > cues["blow"] - 0.05:
            continue
        if k % 3 != 1:
            tune.add(twang(note(name), step * 1.7, rng, 1.8), at, 0.42, -0.2)
            tune.add(tom(105 if k % 3 else 80, 0.2), at, 0.3)
        tune.add(hat(rng, 0.012), at, 0.09, 0.3)
    for i, (at, side) in enumerate(zip(cues["shots"], (0.7, -0.6, 0.3), strict=True)):
        foley.add(laser(0.3, 3400 - 250 * i), at, 0.42, side * 0.4)
        foley.add(blast(0.55, rng), at + 0.07, 0.5, side)
        foley.add(whistle(0.5, 1500 - 150 * i, 380), at + 0.12, 0.07, side)
    for k in range(7):  # it spins on her finger
        foley.add(whoosh(0.09, 700, 5000, rng), cues["spin"] + k * 0.062, 0.2, 0.3)
    foley.add(tom(260, 0.08), cues["blow"] - 0.06, 0.3)
    t = seconds(0.3)
    blow = noise(0.3, 700, 3200, rng) * np.interp(t, [0, 0.06, 0.18, 0.3], [0, 1, 0.8, 0])
    foley.add(blow, cues["blow"], 0.26, 0.1)

    line = cues["line"]
    for i, name in enumerate(("A2", "E3", "A3", "C4", "E4")):
        tune.add(twang(note(name), 1.5, rng, 1.4), line - 0.05 + i * 0.03, 0.2, -0.3)
    # whistled, as they do before a duel
    for name, late, long in (("E5", 0.42, 0.14), ("A5", 0.57, 0.14), ("E5", 0.72, 0.48)):
        tune.add(whistle(long, note(name) * 0.97, note(name), note(name)), line + late, 0.13, 0.3)
    foley.add(laser(0.45, 4200, 160), cues["last"], 0.6)
    foley.add(blast(0.8, rng), cues["last"] + 0.1, 0.8)


def voltio(tune: Mix, foley: Mix, cues: dict, rng: Rng) -> None:
    """An arcade machine in a hurry, lightning, and somebody pulls the plug."""
    foley.add(pulse(0.2, 900, 90), 0.02, 0.2)
    foley.add(pulse(0.12, 200, 2400, width=0.25), cues["on"] - 0.1, 0.18)
    step = 0.27 / 3
    bars = (("A3", "C4", "E4", "A4"), ("F3", "A3", "C4", "F4"), ("G3", "B3", "D4", "G4"))
    k, start = 0, cues["jumps"][0] - 4 * step
    while (at := start + k * step) < cues["off"]:
        bar = bars[(k // 8) % 3]
        high = 2 if at < cues["burst"] else 4
        tune.add(pulse(step * 0.9, note(bar[k % 4]) * high, width=0.25), at, 0.13, 0.3)
        if k % 2 == 0:
            tune.add(pulse(step * 1.6, note(bar[0]) / 2), at, 0.17, -0.1)
        if k % 4 == 0:
            tune.add(kick(), at, 0.6)
        if k % 4 == 2:
            t = seconds(0.1)
            tune.add(crunch(0.1, 9000, rng) * np.exp(-t / 0.03), at, 0.26)
        tune.add(crunch(0.03, 20000, rng), at, 0.06, -0.3)
        k += 1
    for i, at in enumerate(cues["jumps"]):  # the signal breaks
        side = (0.7, -0.4, 0.1)[i]
        foley.add(crunch(0.15, 2600 + 1500 * i, rng), at - 0.02, 0.3, side)
        foley.add(pulse(0.12, 2600, 300, 1700, width=0.12), at, 0.2, side)
    charge = cues["burst"] - cues["charge"]
    buzz = pulse(charge, 60, 190, width=0.15) * np.linspace(0.2, 1, int(charge * RATE))
    sparks = noise(charge, 2500, 11000, rng) * (crunch(charge, 45, rng) > 0.3)
    foley.add(buzz, cues["charge"], 0.24)
    foley.add(sparks, cues["charge"], 0.14, 0.2)
    t = seconds(0.55)
    foley.add(crunch(0.55, 5200, rng) * np.exp(-t / 0.13), cues["burst"], 0.45)
    for i, name in enumerate(("E5", "A5", "C#6", "E6", "A6")):  # one up
        foley.add(pulse(0.075, note(name)), cues["burst"] + 0.02 + i * 0.05, 0.14)
    fall = cues["dot"] - cues["off"]
    foley.add(pulse(fall, 1400, 300, 60, width=0.3), cues["off"], 0.3)
    foley.add(whistle(0.3, 9500, 4000), cues["dot"] - 0.05, 0.05)
    foley.add(tom(120, 0.12), cues["dot"], 0.5)


RECORDERS = {
    f.__name__: f
    for f in (
        tiburon,
        maniaca,
        roca,
        novato,
        calculadora,
        fanfarron,
        cabulera,
        sombra,
        cazadora,
        voltio,
    )
}
