# The music is sorted by style into playlists, played by a jukebox

Pull request: #151

Every song belongs to a style of music (tango and milonga, folklore, candombe and carnival, tropical, jazz and blues, Mediterranean, round the world, film music, calm, lounge), and each style is a playlist. **By game**, the default, plays in each game the playlist that suits it: tango in truco and checkers, jazz in poker, calm in mahjong. It starts with a song written for that game, so its identity is still the first thing heard, and there is more music than its own three songs.

The settings have the jukebox, modelled on Bloons TD 6's and on what Spotify and YouTube Music have taught everyone:

- What sounds is at the top and stays there while the list scrolls, with shuffle (the crossed arrows), previous, play, next and repeat in the usual order.
- **Shuffle everything** plays any song of the app in one press, and pressed again goes to another.
- The play button of a playlist plays it in the whole app, until **By game** is pressed. Pages then change nothing.
- A playlist opens to show its songs, and says which games play it. Pressing a song plays it at once, even one that isn't ticked, because one has to hear a song to decide about it.
- Songs can be unticked, one by one or by playlist, and then no playlist plays them. Everything starts ticked, and what is stored is what was turned off: a song added later is heard without having to look for it.
- A playlist with nothing ticked is silent, and says so.
- Pressing play with the sound off turns it on. Volume and mute aren't repeated here.

**Songs have names of songs.** The first ones were the games' own moves (Vale cuatro, Exactly fifteen) and read as anything but music; plain numbers (Truco 1) said nothing. They are now in the manner of Bloons' (Sunset Samba, Fiesta Flamenco): Tarantella turbulenta, Humo blue, Milonga de midnight. They are in Spanish in both languages, like the games' terms.

This replaces what `2026-12-23-each-game-has-its-music.md` says of each game hearing only its own songs and of there being no names nor skip button, and the names in `2026-12-24-truco-has-more-music.md`. The table itself still shows neither.
