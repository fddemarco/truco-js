# A signal lasts long enough to be read, and the game never waits for it

A bot partner's signal lasted 0.3 s, which was over before it was read. Now it lasts 1 s.
A rival's slip in the story goes from 1 s in the first league to 0.5 s in the last (it was 0.7 s in all of them), so reading it gets harder with the rivals. Outside the story it goes by the bot's level.

- **The game doesn't wait.** The rival's bot used to hold its move for about a second and a half while a signal slipped. It gave the signal away before it was seen, and it stopped the game. Now the bot plays as always.
- **Nothing cuts it short.** A signal that has begun is made whole, whatever card is played and whatever hand is dealt.
- **Up to three wait their turn** on a face, one after another with a short rest between them.
- **A partner's still waits to be looked at,** and is dropped if its card is played before that: it has nothing left to say.

This replaces "the rival waits for it" in [the rivals' slips](2026-12-31-rivals-let-signals-slip.md), and the 0.3 s of [a bot's signal](../adr/2026-12-27-a-bots-signal-waits-for-the-person.md).
