# Where these words come from

The files here are built by `tools/words/build.py`. Each one keeps its source's licence, which isn't the rest of the repository's. Why these sources: `docs/adr/0015-word-lists-with-free-licences.md`.

## `en.dawg`

ENABLE (Enhanced North American Benchmark Lexicon), compiled by Alan Beale and M. Cooper and placed in the public domain. Taken from the CPAN module Games::Word::Wordlist::Enable 2010090401 ("the word list itself [...] is in the public domain"), plus the words in `tools/words/en.extra.txt`.

## `es.dawg`

Derived from the Spanish spelling dictionaries of RLA-ES (Recursos Lingüísticos Abiertos del Español), version 2.8, by Santiago Bosio and the RLA-ES contributors: <https://github.com/sbosio/rla-es>. They are offered under the GNU GPL 3 or later, the GNU LGPL 3 or later, or the Mozilla Public License 1.1 or later. We use them, and offer `es.dawg`, under the **Mozilla Public License 1.1**: <https://www.mozilla.org/en-US/MPL/1.1/>.

Its source form is the original dictionaries, the npm packages [dictionary-es-ar 2.0.0](https://www.npmjs.com/package/dictionary-es-ar/v/2.0.0) (Argentina) and [dictionary-es 4.0.0](https://www.npmjs.com/package/dictionary-es/v/4.0.0) (general), with the changes in `tools/words/`: the endings expanded, accents removed, verbs with pronouns attached, names and abbreviations left out (`es.exclude.txt`), and missing words added (`es.extra.txt`). `uv run tools/words/build.py --dump es` prints every word.

## `en.common.txt`, `es.common.txt`

The 30,000 most common words of each language in [wordfreq](https://github.com/rspeer/wordfreq) 3.1.1, by Robyn Speer (<https://doi.org/10.5281/zenodo.7199437>), under the **Creative Commons Attribution-ShareAlike 4.0** licence: <https://creativecommons.org/licenses/by-sa/4.0/>. Changes: accents removed, and only words the tiles can spell. wordfreq draws on Wikipedia, OPUS OpenSubtitles 2018 (<http://www.opensubtitles.org/>), the SUBTLEX word lists by Marc Brysbaert and others (freely available data), the Google Books Ngrams (<http://books.google.com/ngrams>), the Leeds Internet Corpus and ParaCrawl, among others.

## `en.unsaid.txt`, `es.unsaid.txt`

Ours: words the bots and the hints never play.
