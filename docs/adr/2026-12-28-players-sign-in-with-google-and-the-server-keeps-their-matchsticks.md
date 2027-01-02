# Players can sign in with Google, and the server then keeps their matchsticks

- **Status:** Accepted. Built behind the `accounts` flag, off for everyone. That nobody needs an account to play, and that the first sign-in brings in what the phone had, are superseded by [Everyone signs in before the first game](2026-12-28-everyone-signs-in-before-the-first-game.md)
- **Date:** 2026-12-28

## Context

[Matchsticks will be sold](2026-12-28-matchsticks-are-sold-in-packs.md), and nothing sold can rest on a number that the phone keeps: [its seal](2026-12-28-the-purse-is-sealed-until-a-server-keeps-it.md) stops only casual edits.
A balance on a server has to belong to somebody who can be recognised on another phone.
The app is played offline, and one person looks after it.

## Decision

- **The only way in is Sign in with Google,** and nobody needs it to play. The app never asks by itself: it is in the settings, and later at what is sold and at ranked games.
- **The server believes only Google's signature** on the ID token (`backend/app/accounts/google.py`). It keeps Google's id for the player (`sub`), and neither their name nor their email.
- **A device gets a token of ours,** kept hashed, that lasts a year from its last use. It travels in `X-Account-Token`.
- **The balance is the sum of a list of movements** (`account_movement`): what came in, what was given, what was spent. Rows are only added. There is one at most of each kind for each thing, so asking twice changes nothing.
- **The server has the prices** (`prices.json`, written from the frontend's lists): what each achievement pays, once per account, and what each thing costs.
- **Winning works offline and spending doesn't.** The phone says all its gifts each time it can, and the server pays those it hasn't. To spend, it asks first.
- **The first sign-in to an account brings in what the phone had,** once, up to 5,000 matchsticks or up to what its achievements explain, if that is more. After that, each phone's own purse is set aside while it is signed in.
- **Deleting the account deletes every row of it,** from the settings or from a web page. Google Play asks for both.

## Options considered

- **Google Play Games' sign-in.** It is there for the achievements already, but it is only for Android and for whoever has a player profile.
- **Email and a password, or a link by email.** Passwords to keep, or an email service to pay and look after, and both store the email.
- **A login service (Firebase, Auth0, Clerk).** Another company with the players' data and another bill, to check one kind of token.
- **A balance as a number in a row.** Simpler to read, but nobody could tell where it came from, and a refund or a mistake would have nothing to undo.
- **A queue of offline payments.** Two phones could spend the same matchsticks offline, and the server would have to take something back from one.
- **A fixed limit of 5,000 on what a phone brings.** All the achievements pay 23,050 together, so it would take matchsticks from whoever really won them.

## Consequences

- Whoever changes the app can still claim achievements they haven't won, and things they never bought, the first time. What that gives an account has an end: 23,550 matchsticks for all the gifts there are, and one import. None of it can be sold or passed on.
- What only the phone knows, a wait or how many times the username changed, costs what the phone says. It can only be cheated down, and a phone could skip the wait anyway.
- Another phone doesn't add its matchsticks to an account that has its own. They come back at the sign-out.
- Android's backup brings the token to a new phone, already signed in.
- Signing in sends no nonce: a stolen ID token would be good for an hour. It only ever travels from Google to the app and from it to us, encrypted.
- Sharing the game doesn't pay an account, because the server can't know that anyone shared it. While signed in, the shop doesn't offer it.
- The account's requests wait for each other, on its row. It is one player's few requests.
- Purchases, their checks and refunds come later, as more kinds of movement. What the law asks to keep of a sale will have to survive a deletion, and the page and the privacy policy will have to say so.
