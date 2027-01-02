/** Wood on wood, made with the 3D tables' knocks. */
import { chime, knock } from "$lib/stage/knock";

export const put = () => knock({ pitch: 620, volume: 0.6, length: 0.07 });
export const took = () => {
  knock({ pitch: 520, volume: 0.8, length: 0.08 });
  knock({ delay: 0.05, pitch: 1100, volume: 0.45, length: 0.06 });
};
export const crowned = () => chime([700, 1050, 1500]);
/** A puff. */
export const huffSound = () => knock({ pitch: 1800, volume: 0.4, length: 0.5 });
