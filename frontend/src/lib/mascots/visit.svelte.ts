import { hurried, type Pet, type Step } from "./visits";

interface Stage {
  /** A step starts: shows it, and says how long it lasts, in ms. */
  begin(step: Step): number;
  /** The last one is over. */
  end(): void;
  /** What a tap changes (visits.ts); null: nothing. */
  tapped(who: Pet, now: Step, rest: Step[], taps: number): Step[] | null;
}

/** Plays steps one after the other: `begin` shows one and says how long it lasts, in ms. */
export class Player<S extends object> {
  now = $state.raw<S>()!;
  protected rest: S[] = [];
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(
    first: S,
    private readonly begin: (step: S) => number,
    private readonly end: () => void,
  ) {
    this.now = first;
  }

  /** What is still to come after `now`. */
  get left(): readonly S[] {
    return this.rest;
  }

  play(steps: readonly S[]): void {
    clearTimeout(this.timer);
    const [step, ...rest] = steps;
    if (!step) return this.end();
    this.rest = rest;
    this.now = step;
    this.timer = setTimeout(() => this.play(this.rest), this.begin(step));
  }

  stop(): void {
    clearTimeout(this.timer);
  }
}

/** One mascot's visit: plays its steps, and changes them when it is tapped. */
export class Visit extends Player<Step> {
  private taps = 0;

  constructor(
    readonly who: Pet,
    first: Step,
    private readonly stage: Stage,
  ) {
    super(
      first,
      (step) => stage.begin(step),
      () => stage.end(),
    );
  }

  tap(): void {
    const next = this.stage.tapped(this.who, this.now, this.rest, this.taps);
    if (!next) return;
    if (this.now.mood !== "eat") this.taps++;
    this.play(next);
  }

  /** Off it goes, now. */
  hurry(): void {
    this.play(hurried(this.who, this.now));
  }
}
