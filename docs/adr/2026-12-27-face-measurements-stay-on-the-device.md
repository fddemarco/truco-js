# Face measurements stay on the device

- **Status:** Accepted
- **Date:** 2026-12-27

## Context

The camera signals are read in the browser, and until now nothing about the face outlived the frames it came from. That left no way to know how well they are read: the detectors' limits were set by hand, and a change could only be judged by playing. Improving them needs measurements of real faces making the signals, and those are personal data, close to biometric.

## Decision

- The app never sends or logs anything measured from a face. Only the recognised signal leaves the browser, as a move.
- The guided test in `/dev` records the numbers the detectors read per frame (expression scores, distances between points of the face, measures of the mouth and nose crops). It records no image, no crop and none of the 478 landmarks.
- A recording lives in the page's memory and goes with it. The person can save it to a file, which is theirs to share or not. The app doesn't store it or upload it.
- Recordings are never committed to the repository. The tests use made-up faces.

## Options considered

- **Record video or photos.** The best material to train on, and the most intrusive. An earlier recording tool was removed.
- **Keep the raw landmarks.** They would let a later detector measure something new, but they are the shape of someone's face.
- **Send the results to the server.** It would gather many faces without anyone doing anything. It would also need consent, storage, a way to delete and a policy, for a game's experiment.
- **Keep recordings in the browser's storage.** Handy to compare versions, but it leaves measurements on a computer that others may use, without anyone having asked for it.

## Consequences

- A change to a detector can be measured on the same faces as the one before, from a saved file.
- A detector that needs a measurement the recordings don't have needs a new test.
- Tuning depends on people choosing to share a file.
- If signals are ever learnt from the player's own examples, those have to be kept: that takes a new record.
