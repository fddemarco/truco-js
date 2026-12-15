# Camera señas: experiments

One entry per `pnpm senas eval` run: the hypothesis written before it, the traces it ran on,
a table per detector, and a verdict written after. Traces are recorded at `/lab/senas`
("Grabar sesión") and stay out of the repository (they hold landmarks and small crops of a
face): keep them in the project's shared files, `senas-traces/`.

Columns: recall (prompts read as the gesture while prompted), stolen (prompts read as another
seña), false alarms per minute of everything else, median latency from the prompt to the read
counting (includes the player's reaction and the 250 ms hold), AUC of the gesture's activation
alone (1 perfect, 0.5 chance), and where the false alarms happened.

## How to run one

1. At `/lab/senas`, turn the camera on and "Grabar sesión" (about 3 minutes: every gesture
   twice after a neutral face, in a shuffled order, then smiling, talking, turning the head,
   blinking and nodding twice). The page calibrates every detector on it and shows the same
   tables as below. "Descargar grabación" saves the trace.
2. Put traces in the project's shared files (`senas-traces/`), one per session; vary light,
   distance and glasses across them.
3. `pnpm senas eval <dir> --hypothesis "..."` (`--uncalibrated`, `--smooth 0.5`, `--only
sena_05,sena_12`), then write the verdict under the entry.

## Hypotheses waiting for real traces

- H1 (nose, sena_12): the geometry detector's sum (upper lip to nose, wings toward the eyes,
  brows down, eyes narrowed, nose-bridge creases, minus smile and open mouth) reaches AUC > 0.9
  where the noseSneer scores alone stay near chance, and calibration helps it because every
  term is measured from the player's own neutral face.
- H2 (lip bite, sena_05): teeth showing over a thinner, less red lower lip with the jaw closed
  separates a bite from a rolled lip, a smile and talking better than mouthRollLower.
- H3 (learned): a softmax regression trained on one round of the player's session beats both
  hand-made signals on the other round, as long as the session includes the confounders.
- H4 (camera gestures): if H1/H2 fail, the alternatives the tracker reads best are closing
  both eyes (eyeBlink is its most reliable score; the 250 ms hold rules out blinks) and puffing
  the cheeks; frowning risks false alarms when concentrating, pressed lips when thinking.
  Target for a swap: recall ≥ 95%, under 0.5 false alarms a minute, no stolen prompts.

The plumbing was checked end to end in headless Chromium with a fake camera playing avatar
art (record, calibrate, measure, download, `pnpm senas eval` on the file); avatar art is no
evidence about real faces, so no numbers are logged from it.
