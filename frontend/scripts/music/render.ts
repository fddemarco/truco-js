/**
 * Makes the games' music: plays the scores in `scores/<game>.ts` with a bank of recorded
 * instruments and writes `static/audio/<game>/<song>.ogg`.
 *
 *     pnpm music                    every song
 *     pnpm music truco escoba       those games'
 *     pnpm music truco/vale-cuatro  that song
 *     pnpm music --check            only reads the scores, and points out notes that may be sour
 *
 * Needs ffmpeg. The bank (MuseScore General, MIT; see static/audio/LICENSES.md) is fetched once
 * into assets/work/, pinned by its hash.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { SoundBankLoader, SpessaSynthProcessor, type BasicSoundBank } from "spessasynth_core";
import { voiceOf } from "./band.ts";
import { perform, type Performance } from "./perform.ts";
import type { Song } from "./score.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "../../static/audio");
const WORK = join(HERE, "../../../assets/work/music");
const RATE = 44100;
/** Silence kept after the last note, for the instruments to die away. The story's pieces cross
 * their next round with it (`ROUND_S`, audio.svelte.ts). */
const TAIL = 3.5;

const BANK = {
  url: "https://registry.npmjs.org/@librescore/sf3/-/sf3-0.8.0.tgz",
  file: "package/MuseScore_General_Lite.sf3.wasm",
  sha256: "916aaca6b0eb9f9083eb42399614acb2ff4ec72ce28dffff1814592a9696b479",
};

/** One file of a .tar: headers of 512 bytes, each followed by its file. */
function untar(tar: Buffer, name: string): Buffer {
  for (let at = 0; at < tar.length;) {
    const field = (from: number, size: number) =>
      tar.toString("latin1", at + from, at + from + size).replace(/\0.*$/s, "");
    const size = parseInt(field(124, 12), 8) || 0;
    if (field(0, 100) === name) return tar.subarray(at + 512, at + 512 + size);
    at += 512 + Math.ceil(size / 512) * 512;
  }
  throw new Error(`${name} isn't in the archive`);
}

async function bank(): Promise<BasicSoundBank> {
  const path = join(WORK, "bank.sf3");
  if (!existsSync(path)) {
    console.log(`fetching ${BANK.url}`);
    const res = await fetch(BANK.url);
    if (!res.ok) throw new Error(`${BANK.url}: ${res.status}`);
    mkdirSync(WORK, { recursive: true });
    writeFileSync(path, untar(gunzipSync(Buffer.from(await res.arrayBuffer())), BANK.file));
  }
  const data = readFileSync(path);
  const hash = createHash("sha256").update(data).digest("hex");
  if (hash !== BANK.sha256) throw new Error(`${path} isn't the bank we use: ${hash}`);
  return SoundBankLoader.fromArrayBuffer(new Uint8Array(data).buffer);
}

/** One player alone, on two interleaved channels. */
async function solo(
  song: Song,
  played: Performance,
  player: string,
  sounds: BasicSoundBank,
): Promise<Float32Array> {
  const out = new SpessaSynthProcessor(RATE, { eventsEnabled: false });
  await out.ready;
  out.soundBankManager.addSoundBank(sounds, "main");
  const { plays, pan = 0, room = 0.4 } = song.band[player];
  const { program, bank = 0, kind } = voiceOf(plays);
  const channel = kind === "kit" ? 9 : 0;
  out.controllerChange(channel, 0, bank);
  out.programChange(channel, program);
  out.controllerChange(channel, 7, 100);
  out.controllerChange(channel, 10, Math.round(64 + pan * 63));
  out.controllerChange(channel, 91, Math.round(room * 127));
  out.controllerChange(channel, 93, 0);
  const events = played.players[player];
  const total = Math.ceil((played.seconds + TAIL) * RATE);
  const left = new Float32Array(total);
  const right = new Float32Array(total);
  let next = 0;
  for (let at = 0; at < total;) {
    while (next < events.length && events[next].time * RATE <= at) {
      const e = events[next++];
      if (e.type === "on") out.noteOn(channel, e.a, e.b);
      else if (e.type === "off") out.noteOff(channel, e.a);
      else out.controllerChange(channel, e.a as 1, e.b);
    }
    const size = Math.min(128, total - at);
    out.process(left, right, at, size);
    at += size;
  }
  const both = new Float32Array(total * 2);
  for (let i = 0; i < total; i++) {
    both[i * 2] = left[i];
    both[i * 2 + 1] = right[i];
  }
  return both;
}

/**
 * How loud each player should be, in LUFS, by what they do: whoever sings is in front. A
 * recorded instrument's own level says nothing, so each one is measured alone and brought here;
 * `gain` in the score moves it from there.
 */
const PLACE = { lead: -20, comp: -27.5, bass: -26, drums: -29 };

function place(song: Song, player: string): number {
  const parts = song.form.map((s) => s.parts[player]).filter((p) => p !== undefined);
  const kinds = parts.map((p) => (typeof p === "string" || p.kind === "duet" ? "lead" : p.kind));
  return PLACE[kinds.includes("lead") ? "lead" : (kinds[0] ?? "comp")];
}

async function synth(song: Song, played: Performance, sounds: BasicSoundBank) {
  let mix: Float32Array | null = null;
  for (const player of Object.keys(song.band)) {
    const alone = await solo(song, played, player, sounds);
    const heard = ffmpeg(["-af", "ebur128", "-f", "null", "-"], Buffer.from(alone.buffer));
    const loudness = Number(/Integrated loudness:\s+I:\s+(-?[\d.]+) LUFS/.exec(heard)?.[1]);
    if (!(loudness > -65)) throw new Error(`"${player}" can't be heard`);
    const gain = 10 ** ((place(song, player) + (song.band[player].gain ?? 0) - loudness) / 20);
    mix ??= new Float32Array(alone.length);
    for (let i = 0; i < mix.length; i++) mix[i] += alone[i] * gain;
  }
  return Buffer.from(mix!.buffer);
}

const RAW = ["-f", "f32le", "-ar", String(RATE), "-ac", "2", "-i", "-"];
function ffmpeg(args: string[], input: Buffer): string {
  const res = spawnSync("ffmpeg", ["-hide_banner", "-y", ...RAW, ...args], {
    input,
    maxBuffer: 1 << 28,
  });
  if (res.status !== 0) throw new Error(res.stderr?.toString() || "is ffmpeg installed?");
  return res.stderr.toString();
}

/**
 * The finish: no rumble, a touch of compression so that quiet parts carry on a phone, and the
 * loudness of the rest of the app's music (−16 LUFS, as import-art.mjs), in two passes.
 */
function master(audio: Buffer, song: Song, path: string) {
  const seconds = audio.length / 8 / RATE;
  const finish = [
    "highpass=f=38",
    "acompressor=threshold=-20dB:ratio=2:attack=25:release=250",
    `afade=t=out:st=${(seconds - 1.5).toFixed(2)}:d=1.5`,
  ].join(",");
  const target = "I=-16:TP=-1.5:LRA=20";
  const heard = ffmpeg(
    ["-af", `${finish},loudnorm=${target}:print_format=json`, "-f", "null", "-"],
    audio,
  );
  const m = JSON.parse(heard.slice(heard.lastIndexOf("{"), heard.lastIndexOf("}") + 1));
  const measured = `measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}`;
  mkdirSync(dirname(path), { recursive: true });
  ffmpeg(
    [
      ...["-af", `${finish},loudnorm=${target}:${measured}:linear=true`, "-ar", "48000"],
      ...["-c:a", "libopus", "-b:a", "60k", "-bitexact"],
      ...["-metadata", "artist=Ignitro", path],
    ],
    audio,
  );
}

const args = process.argv.slice(2);
const check = args.includes("--check");
const wanted = args.filter((a) => !a.startsWith("--"));
const games = readdirSync(join(HERE, "scores")).map((f) => f.replace(/\.ts$/, ""));
const sounds = check ? null : await bank();
for (const game of games) {
  const songs: Record<string, Song> = (await import(`./scores/${game}.ts`)).default;
  for (const [name, song] of Object.entries(songs)) {
    const id = `${game}/${name}`;
    if (wanted.length && !wanted.includes(game) && !wanted.includes(id)) continue;
    const played = perform(id, song);
    played.warnings.forEach((w) => console.warn(`  ! ${w}`));
    if (sounds) master(await synth(song, played, sounds), song, join(OUT, `${id}.ogg`));
    console.log(`${id} · ${Math.round(played.seconds)} s`);
  }
}
