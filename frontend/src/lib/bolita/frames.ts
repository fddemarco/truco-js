/** The flat table's clock: the stage's `animate` without the stage. */
export function animate(
  seconds: number,
  step: (t: number) => void,
  maxDt = 1,
  alive: () => boolean = () => true,
): Promise<void> {
  return new Promise((done) => {
    if (seconds <= 0) {
      step(1);
      return done();
    }
    let t = 0;
    let last: number | null = null;
    const frame = (now: number) => {
      if (!alive()) return;
      if (last !== null) t = Math.min(1, t + Math.min((now - last) / 1000, maxDt) / seconds);
      last = now;
      step(t);
      if (t < 1) requestAnimationFrame(frame);
      else done();
    };
    requestAnimationFrame(frame);
  });
}
