# 0011. An online game starts as a room, in the game's own row

- **Status:** Accepted
- **Date:** 2026-12-22
- **Pull request:** #95

## Context

Until now an online game was created whole: its format, its bots and which seats were for people were fixed before anyone got the link, and it started by itself when the last seat was taken. The host had to guess how many friends would come, everyone had to pick a seat, and nothing could change without creating another game and sending another link.

Setting it up together needs state the server didn't keep: who is here before there is a game, and what the host has chosen so far. The API is stateless and polled, one address may have 3 games open, and a lobby closes 5 minutes after it was created (0002).

## Decision

- **A room is a stored `TableGame` that deals nothing** (`app/games/room.py`): its people, its bots, the places they have and the game's options. It uses the same table, polling, conditional answers, deadline and limits as any game.
- **When the host starts, the game takes the room's row**, under the same id. The view at `GET /api/games/{id}` changes from a room's to a game's, and each person's token goes on working. The view's version and the count of steps go on too.
- **The game keeps its room**, so the same people can go back to it when the game is over and play another at the same link, with a new 5-minute deadline.
- **The host is a person in the room**, known by their own token. If they close the page, the next one who came in is the host. The game's host token exists only once the game does.
- **The server gives the places**, in join order and alternating teams. Only the host moves people.

## Options considered

- **Rooms in their own table, creating a game when they start:** two ids and two sets of tokens for one link, a redirect every client has to get right, and the limits and the sweep written twice.
- **Editing a game that hasn't started:** the least new code, but a game's seats and rules are fixed when it is built, in every game. Each one would need a state in which they aren't.
- **Keeping the setup in the host's browser until it starts:** no server state, but nobody can see who is there, which is what a lobby is for.
- **A room that becomes its game in place** (chosen).

## Consequences

- One link lasts from the invitation to the last rematch.
- A row's type can change between two requests. A client has to look at each view (`room: true`), and a request meant for a room answers 409 once the game has started.
- A stored game carries its room (a few hundred bytes), and rooms are pickles like games: renaming their fields breaks the ones open during a deploy, which last 5 minutes.
- Someone whose phone is in another app stays in the room as away, since they are probably sending the link. Only closing the page frees the place, after 8 seconds.
- `POST /api/games` with its seats stays: offline games, the other card games and scripts use it.
