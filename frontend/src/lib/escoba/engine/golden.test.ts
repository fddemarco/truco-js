// @vitest-environment node
import { playsAsPython } from "$lib/local/game/replay";
import escoba from "../offline";
import recorded from "./golden.jsonl?raw";

playsAsPython(escoba, recorded);
