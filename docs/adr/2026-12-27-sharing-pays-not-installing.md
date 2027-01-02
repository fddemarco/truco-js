# Sharing the app pays matchsticks, whether or not anyone installs it

- **Status:** Accepted
- **Date:** 2026-12-27

## Context

Players should earn matchsticks for bringing friends. The first idea was a day of the story's rest for each friend who installs the app from the player's link.
Google Play does hand the app it installs what its link carried, but only on the new phone: telling the phone of whoever invited needs a server.
The app has none, and the website's can't be it: it is behind a login ([the record](2026-12-26-the-website-is-private.md)).

## Decision

- What pays is sharing: choosing where to send the link in the phone's menu, or copying it. There is no server, and nothing leaves the phone.
- A player's first three times ever pay a lot, less each time. After them, from the next Monday, the first three times of each week pay a little, less each time.
- The link is the same for everyone. It says `utm_source=app&utm_medium=share`, so Play Console counts the visits it brings, without knowing whose they are.
- How many times were paid is in the purse, on the phone. The amounts and the rules are in `frontend/src/lib/shop/share.ts`.

This changes one rule of [money and matchsticks](2026-12-24-money-buys-only-permanent-things.md): matchsticks are earned by playing and by sharing. They are still never sold.

## Options considered

- **Paying for each install, counted by a small public server.** It is the only one that rewards what we want. It needs a second deployment open to anyone, a hashed id of each phone so that it counts once, and saying so in Google Play's data safety form. Google also [advises against rewarding installs](https://android-developers.googleblog.com/2017/06/google-plays-policy-on-incentivized.html), and may leave them out of its charts. It can come later, over the same purse.
- **A code the friend sends back.** No server either, but most friends wouldn't do it.
- **The same amount every day.** Simpler, but it pays for pressing a button daily.

## Consequences

- Someone who shares with nobody is paid the same. That is why it pays less each time and stops until Monday.
- The first three times give 850 matchsticks, as much as 28 wins. If the shop or the trips lose their point, lower those first.
- The week goes by the phone's clock, as the story's waits do: whoever moves it can earn it again.
- Emptying the app's data starts the first three times again, with an empty purse.
- The link opens nothing until the app is published in Google Play.
