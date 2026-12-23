/** Chancho va for someone new: the controls and examples worked out by rules.ts. */
import { cards, l, litIn, only, SPACE, type Guide } from "$lib/guide/guide";
import { fourOf, goodPass, letterFor, WORD } from "./rules";

const HAND = l("Tu mano", "Your hand");

const hand = cards("3o 3c 3e 1b");
const pass = only(hand.filter((c) => goodPass(hand, c)));
const four = cards("3o 3c 3e 3b");
if (fourOf(four) !== 3) throw new Error("bad example");

const names = [l("Ana", "Ana"), l("Vos", "You"), l("Beto", "Beto"), l("Caro", "Caro")];
const times = [0, 520, 800, 940];
const last = only(letterFor(times));
const secs = (ms: number) =>
  ms ? l(`${(ms / 1000).toFixed(2).replace(".", ",")} s`, `${(ms / 1000).toFixed(2)} s`) : null;

export const CHANCHO_GUIDE: Guide = {
  controls: [
    l(
      "Tocá una carta para pasarla. Hasta que elijan todos, podés tocar otra y cambiarla.",
      "Tap a card to pass it. Until everyone has chosen, you can tap another to change it.",
    ),
    l(
      "Tocá el botón grande ✋ para poner la mano, ¡lo más rápido que puedas!",
      "Tap the big ✋ button to put your hand down, as fast as you can!",
    ),
  ],
  keys: [
    { key: "1-4", does: l("Pasar una carta", "Pass a card") },
    { key: SPACE, does: l("Poner la mano", "Put your hand down") },
  ],
  examples: [
    {
      title: l("Juntar cuatro iguales", "Gathering four of a kind"),
      body: l(
        "Todos tienen cuatro cartas. Todos a la vez pasan una **al de la izquierda** y reciben otra. Pasá la que no te sirve.",
        "Everyone holds four cards. All at once, each passes one **to the left** and gets another. Pass the one that doesn't help you.",
      ),
      rows: [{ caption: HAND, cards: hand, lit: litIn(hand, [pass]) }],
      result: l("Guardás los tres 3 y pasás el 1", "Keep the three 3s and pass the 1"),
    },
    {
      title: l("¡Chancho!", "¡Chancho!"),
      body: l(
        "Cuando juntás **los cuatro de un número**, ponés la mano en la mesa.",
        "When you hold **all four of a number**, you put your hand on the table.",
      ),
      rows: [{ caption: HAND, cards: four, lit: [0, 1, 2, 3] }],
      result: l("¡A poner la mano! ✋", "Hand down! ✋"),
    },
    {
      title: l("Los demás corren", "Everyone else races"),
      body: l(
        "Apenas alguien pone la mano, ponés la tuya, **tengas lo que tengas**. El último se lleva una letra.",
        "As soon as someone's hand goes down, put yours down, **whatever you hold**. The last one takes a letter.",
      ),
      lines: names.map((label, i) => ({
        label,
        value: secs(times[i]) ?? l("puso la mano", "hand down first"),
      })),
      result: l(`La letra es para ${names[last].es}`, `The letter goes to ${names[last].en}`),
    },
    {
      title: l("No te apures de más", "Don't jump the gun"),
      body: l(
        "Si ponés la mano **primero y sin cuatro iguales**, la letra te la llevás vos.",
        "If you put your hand down **first without four of a kind**, the letter is yours.",
      ),
      rows: [{ caption: HAND, cards: hand }],
      result: l("Con esto todavía no", "Not with this hand"),
    },
    {
      title: l("La palabra", "The word"),
      body: l(
        "Las letras van formando **CHANCHO**. El que la completa pierde.",
        "The letters spell **CHANCHO**. Whoever completes it loses.",
      ),
      lines: [
        { label: l("Con 1 letra", "With 1 letter"), value: WORD.slice(0, 1) },
        { label: l("Con 4 letras", "With 4 letters"), value: WORD.slice(0, 4) },
        {
          label: l(
            `Con ${WORD.length}, sos el chancho`,
            `With ${WORD.length}, you are the chancho`,
          ),
          value: WORD,
        },
      ],
    },
  ],
};

export default CHANCHO_GUIDE;
