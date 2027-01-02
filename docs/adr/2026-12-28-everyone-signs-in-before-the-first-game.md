# Everyone signs in before the first game

- **Status:** Superseded by [The app starts with no server, no login and one purchase](2026-12-29-one-purchase-and-no-server.md), until there is a server. Its code is kept, behind the `accounts` flag
- **Date:** 2026-12-28

## Context

[The accounts](2026-12-28-players-sign-in-with-google-and-the-server-keeps-their-matchsticks.md) were made for whoever wants one: nobody needed them to play, and the first sign-in brought in the matchsticks of the phone, up to a limit, because they can't be proven.
The app isn't published yet, so no player has matchsticks on a phone to bring along.
The site is private and only for its developers.

## Decision

- **Everyone signs in with Google before the first game,** in the phone's app, from its first release. There is one kind of player and one kind of purse.
- **The first sign-in needs a connection, and playing afterwards doesn't.** The phone remembers who is signed in, and opens and plays offline as before. What is won offline is paid by the server at the next connection, and spending needs one.
- **Every account starts with the same,** given by the server. Nothing that a phone says it has is taken.
- **The site asks for no login of its own.** Its developers turn the accounts on in `/dev` to try them, against the site's own server, so what they try never lands among the players' accounts.

The rest of how accounts work stays: Google as the only way in, the list of movements, the server's prices, and deleting.

## Options considered

- **An account only for who wants one,** as it was built first. Nobody would be stopped at the door, but there would be two kinds of purse, and the server would have to believe a phone once.
- **Playing a few games before asking.** Fewer people would leave at the door, but what they win until then would have to be brought in, which is the same problem.

## Consequences

- Some people will leave at the login. An account can't be optional again without deciding what happens to a purse with none.
- Nobody new can start while the server or Google is down. Whoever is signed in keeps playing.
- The app can't be released before [the players' server](2026-12-28-the-players-server-is-the-api-alone.md) is, and Google Play's reviewers need a Google account to get in with.
- A phone not used for a year has to sign in again, and so does one whose account was deleted elsewhere. What was won offline until then is paid at the next sign-in on that phone.
- Achievements, the story's progress, the username and the avatar are still the phone's, and don't follow the account. A second person who signs in on a phone with achievements is paid for them too, once.
- Whoever changes the app can still claim achievements they haven't won, up to 23,550 matchsticks per account, but no longer things they never bought.
- [Apple's rules](https://developer.apple.com/app-store/review/guidelines/#5.1.1v) don't allow a login that the app's features don't need, and want another way in beside Google's. An iPhone app would have to look at this again.
