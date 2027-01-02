/** A signal of the app's: only the part of the face that changes (shrink-app.mjs). */
import sharp from "sharp";

/** The side of a face in the app, in pixels. */
export const FACE = 384;
/** How far a patch goes past what changes, in pixels. */
const MARGIN = 6;
/** A face's mask, grown by MARGIN one way: `step` is 1 along the rows, and FACE along the columns. */
function grown(mask: Buffer, step: number): Buffer {
  const out = Buffer.alloc(mask.length);
  for (let i = 0; i < mask.length; i++)
    for (let by = -MARGIN; mask[i] && by <= MARGIN; by++) {
      const at = i + by * step;
      const inRow = step > 1 || Math.floor(at / FACE) === Math.floor(i / FACE);
      if (at >= 0 && at < out.length && inRow) out[at] = 255;
    }
  return out;
}

/** What `signal` changes of `base` (their pixels), and the rest transparent. */
export async function patch(base: Buffer, signal: Buffer): Promise<Buffer> {
  const changed = Buffer.alloc(FACE * FACE);
  for (let i = 0; i < changed.length; i++) {
    let most = 0;
    for (let k = 0; k < 4; k++)
      most = Math.max(most, Math.abs(base[i * 4 + k] - signal[i * 4 + k]));
    changed[i] = most > 10 ? 255 : 0;
  }
  // With enough face around it for its edge to fade into the one below without reaching what was
  // there: a tighter one let the neutral mouth show through.
  const around = grown(grown(changed, 1), FACE);
  const mask = await sharp(around, { raw: { width: FACE, height: FACE, channels: 1 } })
    .blur(1.2)
    .toColourspace("b-w")
    .raw()
    .toBuffer();
  const out = Buffer.from(signal);
  for (let i = 0; i < mask.length; i++) {
    if (mask[i]) out[i * 4 + 3] = Math.round((signal[i * 4 + 3] * mask[i]) / 255);
    else out.fill(0, i * 4, i * 4 + 4); // the colours that nobody sees take room too
  }
  return out;
}
