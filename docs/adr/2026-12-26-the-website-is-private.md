# The website is private

- **Status:** Accepted. The players' accounts will have [a public server of their own](2026-12-28-the-players-server-is-the-api-alone.md)
- **Date:** 2026-12-26

## Context

The website was open to anyone with its address ([0005](0005-open-the-app-without-a-password.md)).
Now players get the app from Google Play, and the website is where its makers try what is coming, with `/dev`.

## Decision

The production domain asks for a Vercel login too: Vercel Authentication on **All Deployments**.

## Options considered

- **A public site and a private portal**, two Vercel projects from the same repository: friends could still play online, but there would be two deployments to set up and keep alike.
- **A public site, with a password only to publish:** players wouldn't notice, but unfinished features could be found.

## Consequences

- Nobody without access to the Vercel project can open the site, join an online room by its link, or call the API. The app from Google Play plays offline and isn't affected.
- It is a setting in Vercel's dashboard. If it is turned off the site is open again, as before, but still nobody can publish without write access to the repository.
- Google Play needs a privacy policy at a public address, so it can't be on this site.
- The limits against abuse (0002 to 0004) stay, in case the site opens again.
