// @vitest-environment node
import { playsAsPython } from "$lib/local/game/replay";
import conga from "../offline";
import recorded from "./golden.jsonl?raw";

playsAsPython(conga, recorded);
