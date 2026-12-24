import { hurried, type Pet, type Step } from "./visits";

interface Stage {
  /** A step starts: shows it, and says how long it lasts, in ms. */
  begin(step: Step): number;
  /** The last one is over. */
  end(): void;
  /** What a tap changes (visits.ts); null: nothing. */
  tapped(who: Pet, now: Step, rest: Step[], taps: number): Step[] | null;
}

/** One mascot's visit: plays its steps one after the other, and changes them when it is tapped. */
export class Visit {
  now = $state.raw<Step>()!;
  private rest: Step[] = [];
  private taps = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(
    readonly who: Pet,
    first: Step,
    private readonly stage: Stage,
  ) {
    this.now = first;
  }

  play(steps: Step[]): void {
    clearTimeout(this.timer);
    const [step, ...rest] = steps;
    if (!step) return this.stage.end();
    this.rest = rest;
    this.now = step;
    this.timer = setTimeout(() => this.play(this.rest), this.stage.begin(step));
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

  stop(): void {
    clearTimeout(this.timer);
  }
}
