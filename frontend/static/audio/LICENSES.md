# Where the music comes from

- **`<game>/*.ogg`**: original instrumental pieces, written for this app. Their scores are in `frontend/scripts/music/scores/` and `pnpm music` plays them. Nothing in them is taken from a recording or from another piece.
- **`menu-*`, `music-*`, `settings`**: songs generated with Google's Gemini for this app, under Google's terms of service: Google claims no ownership over what is generated.
- **`card`, `shuffle`, `capture`, `sweep`, `cut`, `win`, `lose`, `story/rain`, `story/letter`, `story/curtain-opens`, `story/curtain-closes`**: made for this app by `tools/sounds/effects.py`, from noise and sums of sines. Nothing in them is recorded.
- **`cheers/*.ogg`**: the words said after a great play, recorded with `tools/cheers/voice.py`. The voice is `am_michael` of **Kokoro 82M** (v0.19), a text-to-speech model by hexgrad under the Apache 2.0 licence, run with sherpa-onnx (Apache 2.0). The fire under it is made by the script, from noise.
- **`victory/*.ogg`**: the MVP's victory scenes. The tunes and the noises (`<character>.ogg`) are made by `tools/victory/sounds.py`. The voices (`<character>-<word>.ogg`) are generated with Google's Gemini text-to-speech in Google AI Studio, from the prompts in `docs/art-prompts.md` Part 7, under the Gemini API's terms: Google claims no ownership over what is generated. Every avatar has its own.

The scores are played with the instruments of **MuseScore General (Lite) 0.2**, a bank of recorded instruments under the MIT licence, some of its samples in the public domain or CC0. The bank itself isn't part of the app, only music played with it. Its credits:

- MuseScore General: © 2018-2021 S. Christian Collins; Debian packaging © 2018-2021 mirabilos.
- MuseScore Drumline samples (CC0): S. Christian Collins and Amir Oosman. Splendid Grand piano, from AKAI S5000 (public domain). Open crash samples from the Versilian Community Sample Library (CC0), Sam Gossner.
- FluidR3 Mono GM: © 2014-2017 Michael Cowgill; temple blocks © 2002 Ethan Winer; drumline cymbals © 2016 Michael Schorsch.
- Fluid (R3) GM: © 2000-2002, 2008 Frank Wen.

MIT licence: <https://opensource.org/license/mit>. The bank's full notice is the `ICMT` text inside it and `package/MuseScore_General_Lite.copyright` in the npm package `@librescore/sf3` 0.8.0, where `pnpm music` gets it.
