"""Each avatar's few seconds of music and noise: a sound for each part of the scene as it comes, on
the scene's beats (frontend/src/lib/victory/beat.json), a chord with the avatar, and the noise of
the finishing touch."""

import json
from pathlib import Path

import numpy as np
from instruments import (
    Mix,
    band,
    bell,
    blast,
    brass,
    cymbal,
    kick,
    laser,
    marimba,
    musicbox,
    noise,
    note,
    pluck,
    pulse,
    seconds,
    twang,
    upright,
    vibes,
    whoosh,
)

SCENES = Path(__file__).resolve().parents[2] / "frontend" / "src" / "lib" / "victory"
# Four parts of what is around, the avatar, and the finishing touch.
*STEPS, AVATAR, FINISH = json.loads((SCENES / "beat.json").read_text())["beats"]


def tiburon(mix: Mix, rng: np.random.Generator) -> None:
    """Three waves, and a double bass that comes nearer."""
    for i, at in enumerate(STEPS[:3]):
        t = seconds(1.0)
        wave = noise(1.0, 200 + 100 * i, 3000, rng) * np.minimum(1, t / 0.1) * np.exp(-t / 0.28)
        mix.add(wave, at, 0.35 + 0.1 * i, (-0.6, 0.6, 0)[i])
    for at, name in zip((*STEPS, STEPS[3] + 0.2), ("E2", "F2", "E2", "F2", "E2"), strict=True):
        mix.add(upright(note(name), 0.35, rng), at, 0.7)
    mix.add(upright(note("A1") * 2, 2.2, rng), AVATAR, 1)
    mix.add(upright(note("E2"), 2.0, rng), AVATAR + 0.02, 0.6)


def maniaca(mix: Mix, rng: np.random.Generator) -> None:
    """Three explosions, each one bigger, and a fuse that somebody lights."""
    mix.add(whoosh(0.4, 200, 3000, rng), STEPS[0], 0.3)
    for i, at in enumerate(STEPS[1:]):
        mix.add(blast(0.5 + 0.2 * i, rng), at, 0.4 + 0.2 * i, (-0.5, 0.5, 0)[i])
    mix.add(brass(note("C4"), 0.5), AVATAR, 0.4, -0.2)
    mix.add(brass(note("F#4"), 0.5), AVATAR, 0.4, 0.2)
    hiss = noise(1.7, 4000, 11000, rng) * (0.6 + 0.4 * rng.random(int(1.7 * 44_100)))
    mix.add(hiss, FINISH, 0.2, 0.3)


def roca(mix: Mix, rng: np.random.Generator) -> None:
    """A guitar without any hurry: a string for each part, and a slow chord."""
    for at, name in zip(STEPS, ("E2", "B2", "G3", "B3"), strict=True):
        mix.add(pluck(note(name), 1.6, rng), at, 0.6)
    for i, name in enumerate(("A2", "E3", "A3", "C4", "E4")):
        mix.add(pluck(note(name), 2.4, rng), AVATAR + 0.05 * i, 0.5, -0.3 + 0.15 * i)


def novato(mix: Mix, rng: np.random.Generator) -> None:
    """The switch of a spotlight that looks for somebody, a ta-da and a cracker."""
    mix.add(kick(0.15), STEPS[0], 0.6)
    for at, name in zip(STEPS[1:], ("E4", "G4", "B4"), strict=True):
        mix.add(marimba(note(name)), at, 0.5)
        mix.add(marimba(note(name)), at + 0.13, 0.35)
    for name in ("C5", "E5", "G5", "C6"):
        mix.add(marimba(note(name), 1.4), AVATAR, 0.5)
    t = seconds(0.3)
    mix.add(noise(0.3, 700, 6000, rng) * np.exp(-t / 0.04), FINISH, 0.7)


def calculadora(mix: Mix, rng: np.random.Generator) -> None:
    """A note for each bar, a line that goes up, and the bell of a right answer."""
    mix.add(whoosh(0.35, 300, 4000, rng), STEPS[0], 0.15)
    scale = ("C4", "D4", "E4", "G4", "A4", "C5", "D5", "E5", "G5", "A5", "C6", "D6", "E6", "G6")
    for i, name in enumerate(scale):
        mix.add(marimba(note(name)), STEPS[1] + 0.055 * i, 0.35, -0.6 + 0.09 * i)
    for i, name in enumerate(("C6", "E6", "G6")):
        mix.add(marimba(note(name)), STEPS[3] + 0.09 * i, 0.4)
    for name in ("C4", "G4", "E5", "B5"):
        mix.add(marimba(note(name), 1.2), AVATAR, 0.5)
    mix.add(bell(1.6), FINISH, 0.4)


def fanfarron(mix: Mix, rng: np.random.Generator) -> None:
    """His own fanfare, and a cymbal for the hat."""
    for at, name in zip(STEPS, ("C4", "F4", "A4", "C5"), strict=True):
        mix.add(brass(note(name), 0.16), at, 0.45)
        mix.add(brass(note(name), 0.1), at + 0.2, 0.35)
    for i, name in enumerate(("F3", "C4", "F4", "A4", "C5")):
        mix.add(brass(note(name), 1.9), AVATAR, 0.42, -0.3 + 0.15 * i)
    mix.add(cymbal(rng, 1.6), FINISH + 0.1, 0.4)


def cabulera(mix: Mix, rng: np.random.Generator) -> None:
    """A music box, the clicks of a wheel that slows down, and a coin."""
    for at, name in zip(STEPS, ("D5", "A5", "F#5", "B5"), strict=True):
        mix.add(musicbox(note(name), 1.4), at, 0.5)
    at, gap = STEPS[2] + 0.1, 0.05
    while at < FINISH - 0.05:
        mix.add(noise(0.012, 1500, 6000, rng), at, 0.35, 0.2)
        at, gap = at + gap, gap * 1.14
    for i, name in enumerate(("D5", "F#5", "A5", "D6")):
        mix.add(musicbox(note(name), 1.8), AVATAR + 0.05 * i, 0.5, -0.3 + 0.2 * i)
    mix.add(bell(1.2), FINISH, 0.35, 0.3)


def sombra(mix: Mix, rng: np.random.Generator) -> None:
    """The blinds, slow steps, and a match in the dark."""
    mix.add(vibes(note("D3"), 1.6), STEPS[0], 0.5)
    for i in range(13):
        mix.add(noise(0.02, 900, 5000, rng), STEPS[1] + 0.05 * i, 0.22, -0.4)
    mix.add(vibes(note("F3"), 1.4), STEPS[2], 0.4)
    mix.add(kick(0.2), STEPS[3], 0.8)
    mix.add(upright(note("D2"), 1.2, rng), AVATAR, 0.7)
    t = seconds(0.5)
    strike = band(rng.standard_normal(len(t)), 1500, 7000)
    mix.add(strike * np.minimum(1, t / 0.02) * np.exp(-t / 0.09), FINISH - 0.04, 0.4)
    for i, name in enumerate(("D3", "A3", "C4", "E4")):
        mix.add(vibes(note(name), 1.9), FINISH + 0.02 * i, 0.4, -0.3 + 0.2 * i)


def cazadora(mix: Mix, rng: np.random.Generator) -> None:
    """A guitar from the far west of somewhere else, and one last shot."""
    for at, name in zip(STEPS, ("E2", "G2", "A2", "B2"), strict=True):
        mix.add(twang(note(name), 0.9, rng), at, 0.7, -0.2)
    mix.add(twang(note("E2"), 2.2, rng), AVATAR, 1, -0.2)
    mix.add(twang(note("B2"), 2.0, rng), AVATAR + 0.05, 0.6, 0.2)
    mix.add(laser(0.3), FINISH, 0.4, 0.4)


def voltio(mix: Mix, rng: np.random.Generator) -> None:
    """An old console that starts: a bass, a scale for the city, and one more life."""
    for at, name in zip(STEPS, ("E3", "E3", "G3", "A3"), strict=True):
        mix.add(kick(), at, 0.7)
        mix.add(pulse(0.18, note(name)), at, 0.3)
    for i, name in enumerate(("E4", "G4", "A4", "B4", "D5")):
        mix.add(pulse(0.05, note(name)), STEPS[2] + 0.07 * i, 0.2, -0.4 + 0.2 * i)
    mix.add(kick(), AVATAR, 0.9)
    for name in ("E4", "B4", "E5"):
        mix.add(pulse(0.4, note(name)), AVATAR, 0.2)
    for i, name in enumerate(("E5", "G5", "E6", "C6", "D6", "G6")):
        mix.add(pulse(0.06, note(name)), FINISH - 0.1 + 0.05 * i, 0.28)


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
