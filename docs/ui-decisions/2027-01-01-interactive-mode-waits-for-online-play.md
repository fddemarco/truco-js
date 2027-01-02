# Interactive mode waits for online play

Truco's interactive mode (calls out of turn, false tallies, claims) is for people who sit at different devices, and online play isn't released, so the app doesn't show it. The flag `interactive` needs `online`: without it, a new table is always strict, even if the last one wasn't, and "Customize" has no choice of rules.

What only talks about it goes too: its lesson ("The free table"), its passages in the rules pages (between `<!-- interactive -->` and `<!-- /interactive -->`), its keys, and its lines in how to play. The word "strict" goes with it, since it says nothing without the other one. The engine, its tests and the table keep the mode, and a game already begun in it can be finished.

Turning on `online` and `interactive` in `/dev` brings it all back.
