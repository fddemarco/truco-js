"""Each avatar's couple of seconds of music and noise: one hit as it comes in, and what rings on."""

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

# When the avatar gets to its place.
HIT = 0.2


def tiburon(mix: Mix, rng: np.random.Generator) -> None:
    """The sea, and a double bass that comes nearer."""
    t = seconds(1.2)
    mix.add(noise(1.2, 250, 3500, rng) * np.minimum(1, t / 0.08) * np.exp(-t / 0.3), 0, 0.5)
    mix.add(upright(note("E1") * 2, 0.3, rng), 0.02, 0.8)
    mix.add(upright(note("F2"), 1.6, rng), HIT, 1)


def maniaca(mix: Mix, rng: np.random.Generator) -> None:
    """An explosion, and a fuse that is still lit."""
    mix.add(blast(1.2, rng), 0.02, 1)
    hiss = noise(1.4, 4000, 11000, rng) * (0.6 + 0.4 * rng.random(int(1.4 * 44_100)))
    mix.add(hiss, 0.4, 0.16)


def roca(mix: Mix, rng: np.random.Generator) -> None:
    """One slow chord of a guitar."""
    for i, name in enumerate(("E2", "B2", "E3", "G3", "B3", "E4")):
        mix.add(pluck(note(name), 1.7, rng), 0.04 + 0.035 * i, 0.5, -0.3 + 0.12 * i)


def novato(mix: Mix, rng: np.random.Generator) -> None:
    """A ta-da, and a cracker."""
    for name in ("C5", "E5", "G5"):
        mix.add(marimba(note(name), 0.3), 0.04, 0.4)
    for name in ("C5", "F5", "A5", "C6"):
        mix.add(marimba(note(name), 1.0), HIT, 0.5)
    t = seconds(0.3)
    mix.add(noise(0.3, 700, 6000, rng) * np.exp(-t / 0.04), HIT, 0.5)


def calculadora(mix: Mix, rng: np.random.Generator) -> None:
    """Four steps up, and the bell of a right answer."""
    for i, name in enumerate(("C5", "E5", "G5", "B5")):
        mix.add(marimba(note(name)), 0.02 + 0.055 * i, 0.6, -0.3 + 0.2 * i)
    mix.add(bell(1.4), 0.25, 0.4)


def fanfarron(mix: Mix, rng: np.random.Generator) -> None:
    """His own fanfare."""
    for name in ("C4", "E4", "G4"):
        mix.add(brass(note(name), 0.1), 0.02, 0.4)
    for i, name in enumerate(("F3", "C4", "F4", "A4")):
        mix.add(brass(note(name), 1.3), HIT - 0.04, 0.45, -0.3 + 0.2 * i)
    mix.add(cymbal(rng, 1.5), HIT - 0.04, 0.35)


def cabulera(mix: Mix, rng: np.random.Generator) -> None:
    """A music box that finds its last notes by luck."""
    for i, name in enumerate(("D5", "F#5", "A5", "D6", "F#6")):
        mix.add(musicbox(note(name), 1.4), 0.02 + 0.055 * i, 0.5, -0.4 + 0.2 * i)


def sombra(mix: Mix, rng: np.random.Generator) -> None:
    """A match, and a chord in the dark."""
    t = seconds(0.5)
    strike = band(rng.standard_normal(len(t)), 1500, 7000)
    mix.add(strike * np.minimum(1, t / 0.02) * np.exp(-t / 0.09), 0.04, 0.3)
    for i, name in enumerate(("D3", "A3", "C4", "E4")):
        mix.add(vibes(note(name), 1.6), HIT + 0.012 * i, 0.4, -0.3 + 0.2 * i)


def cazadora(mix: Mix, rng: np.random.Generator) -> None:
    """One shot, and a guitar from the far west of somewhere else."""
    mix.add(laser(0.35), 0.02, 0.5, 0.3)
    mix.add(twang(note("E2"), 1.6, rng), HIT, 1, -0.2)
    mix.add(twang(note("B2"), 1.5, rng), HIT + 0.05, 0.6, 0.2)


def voltio(mix: Mix, rng: np.random.Generator) -> None:
    """An old console: one more life."""
    mix.add(kick(), 0.02, 0.8)
    for i, name in enumerate(("E5", "G5", "E6", "C6", "D6", "G6")):
        mix.add(pulse(0.06, note(name)), 0.02 + 0.05 * i, 0.3)
    mix.add(whoosh(0.3, 300, 5000, rng), 0, 0.25)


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
