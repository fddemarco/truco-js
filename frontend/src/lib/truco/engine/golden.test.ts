// @vitest-environment node
import { playsAsPython } from "$lib/local/game/replay";
import truco from "../offline";
import recorded from "./golden.jsonl?raw";

playsAsPython(truco, recorded);
