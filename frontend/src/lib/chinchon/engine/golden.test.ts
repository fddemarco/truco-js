// @vitest-environment node
import { playsAsPython } from "$lib/local/game/replay";
import chinchon from "../offline";
import recorded from "./golden.jsonl?raw";

playsAsPython(chinchon, recorded);
