/**
 * A game as text, to keep it in the browser, and back. Plain JSON isn't enough: a game's objects
 * have classes, point to each other (the hand on the table is also the one that can be claimed
 * about), and hold maps and sets. Each object is written once, and the rest say its number.
 *
 * A class that a saved game holds is registered with `saved("name", Class)`. The name is written,
 * not the class's own, which the build shortens: it is for good while there are saved games.
 */
type Class = abstract new (...args: never[]) => object;

const byName = new Map<string, Class>();
const names = new Map<unknown, string>();

export function saved(name: string, type: Class): void {
  byName.set(name, type);
  names.set(type.prototype, name);
}

/** A value: itself, or `[number]` for the object with that number. */
type Value = string | number | boolean | null | [number];
/** An object: its kind and what it holds. `o` plain, `a` list, `m` map, `s` set, or a class. */
type Node = [kind: string, ...Value[]];

export function freeze(root: object): string {
  const nodes: Node[] = [];
  const numbers = new Map<object, number>();
  const write = (value: unknown): Value => {
    if (value === undefined) return null;
    if (value === null || typeof value !== "object") {
      if (typeof value === "function") throw new Error("a saved game can't hold a function");
      return value as Value;
    }
    const known = numbers.get(value);
    if (known !== undefined) return [known];
    const number = nodes.length;
    numbers.set(value, number);
    const node: Node = ["a"];
    nodes.push(node);
    if (Array.isArray(value)) for (const each of value) node.push(write(each));
    else if (value instanceof Map) {
      node[0] = "m";
      for (const [k, v] of value) node.push(write(k), write(v));
    } else if (value instanceof Set) {
      node[0] = "s";
      for (const each of value) node.push(write(each));
    } else {
      const type = Object.getPrototypeOf(value);
      const name = type === Object.prototype ? "o" : names.get(type);
      if (!name) throw new Error(`a saved game can't hold a ${value.constructor.name}`);
      node[0] = name;
      for (const [k, v] of Object.entries(value)) if (v !== undefined) node.push(k, write(v));
    }
    return [number];
  };
  write(root);
  return JSON.stringify(nodes);
}

/** What `freeze` wrote; it throws if this version of the code can't read it. */
export function thaw(text: string): unknown {
  const nodes = JSON.parse(text) as Node[];
  const made = nodes.map(([kind]): object => {
    if (kind === "a") return [];
    if (kind === "m") return new Map();
    if (kind === "s") return new Set();
    if (kind === "o") return {};
    const type = byName.get(kind);
    if (!type) throw new Error(`nothing is saved as ${kind} any more`);
    return Object.create(type.prototype) as object;
  });
  const read = (value: Value): unknown => (Array.isArray(value) ? made[value[0]] : value);
  nodes.forEach(([, ...held], i) => {
    const into = made[i];
    if (Array.isArray(into)) for (const each of held) into.push(read(each));
    else if (into instanceof Set) for (const each of held) into.add(read(each));
    else
      for (let k = 0; k < held.length; k += 2) {
        if (into instanceof Map) into.set(read(held[k]), read(held[k + 1]));
        else Object.assign(into, { [held[k] as string]: read(held[k + 1]) });
      }
  });
  return made[0];
}
