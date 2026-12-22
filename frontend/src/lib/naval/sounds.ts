/** The guns, made with the 3D tables' knocks. */
import { knock } from "$lib/stage/knock";

export const boom = (delay = 0) => {
  knock({ delay, pitch: 110, volume: 0.9, length: 0.6 });
  knock({ delay, pitch: 420, volume: 0.35, length: 0.2 });
};
export const splash = () => {
  knock({ pitch: 1500, volume: 0.28, length: 0.4 });
  knock({ delay: 0.12, pitch: 3200, volume: 0.12, length: 0.45 });
};
export const hit = () => {
  knock({ pitch: 170, volume: 1, length: 0.55 });
  knock({ pitch: 950, volume: 0.4, length: 0.22 });
};
export const sink = () => {
  knock({ delay: 0.1, pitch: 90, volume: 1, length: 0.9 });
  knock({ delay: 0.35, pitch: 600, volume: 0.25, length: 0.8 });
};
