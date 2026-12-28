# The app says it is for people of 13 or older

- **Status:** Accepted
- **Date:** 2026-12-28

## Context

Google Play asks for the ages an app is for, by groups, and one group under 13 brings [its Families rules](https://support.google.com/googleplay/android-developer/answer/9893335).
Nothing in Ignitro is unfit for a child, and its owner would have it for all ages.
But [everyone signs in with Google before the first game](2026-12-28-everyone-signs-in-before-the-first-game.md), and [Google's own rules](https://developers.google.com/terms/api-services-user-data-policy) don't let an app that is also for children ask for a Google account: it has to be playable without one.

## Decision

- **In Play Console, the target ages are 13-15, 16-17 and 18 and over.** The privacy policy says the same.
- It is about whom the app is aimed at. The content rating is another form, answered by what the app shows.

## Options considered

- **All ages.** The sign-in would have to be optional again, with a purse of its own for whoever has no account, and what is kept about children has laws of its own in each country.
- **18 and over.** It would keep out people for no reason.

## Consequences

- We found nothing from Google that says that the ages chosen change an app's place in the store's searches.
- The app can't be in the store's sections for children.
- Google can refuse the answer if the store's page looks made for children, and it names youthful animation and young characters. The avatars are cartoons, so the store's images should show the table and the cards first.
- An account that turns out to be a younger child's is deleted when somebody writes to us.
- Changing it later means answering the form again and another review.
