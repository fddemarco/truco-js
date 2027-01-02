import type { StatKey, Text } from "./levels";

const l = (es: string, en: string): Text => ({ es, en });

export type Thumb = { name: Text; text: Text; stats: StatKey[] };

/**
 * Quick counts: how to work a chance out in your head at the table, under the chart that has the
 * exact one (`stats`), and all together in the machete. Each says a number to start from and how
 * much every step adds. `thumbs.test.ts` holds each one to the exact odds over its range.
 */
export const THUMBS: Thumb[] = [
  {
    name: l("Ganar el envido", "Winning the envido"),
    stats: ["openerLast"],
    text: l(
      "22 de mano es 50 %, y cada punto suma **6 %**. Desde 27 (83 %), cada punto suma **3 %**. De pie, contá un punto menos.",
      "22 leading is 50%, and each point adds **6%**. From 27 (83%), each point adds **3%**. Playing last, count one point less.",
    ),
  },
  {
    name: l("Ganarle el envido a tres", "Winning the envido against three"),
    stats: ["tallyRivals"],
    text: l(
      "28 de pie les gana a los tres el 57 % de las veces, y cada punto suma **8 %**.",
      "28 playing last beats all three 57% of the time, and each point adds **8%**.",
    ),
  },
  {
    name: l("Ganarle al que cantó envido", "Beating the one who sang envido"),
    stats: ["envidoOdds"],
    text: l(
      "Si canta desde 27 y miente poco, 27 de mano gana el 47 %. Cada punto suma **12 %**, hasta 30.",
      "If they sing from 27 and seldom lie, 27 leading wins 47%. Each point adds **12%**, up to 30.",
    ),
  },
  {
    name: l("Que alguien tenga un tanto", "Someone having a tally"),
    stats: ["tallyChart"],
    text: l(
      "El 60 % de las manos llega a 20. Por cada punto más, restá **5 %**, hasta 27.",
      "60% of hands reach 20. For each point more, take away **5%**, up to 27.",
    ),
  },
  {
    name: l("Recibir una carta buena", "Being dealt a good card"),
    stats: ["cardOdds"],
    text: l(
      "Cada carta que te sirve suma **7 %**, hasta cinco cartas. Las cuatro bravas: 28 %.",
      "Each card you could use adds **7%**, up to five cards. The four top cards: 28%.",
    ),
  },
  {
    name: l("Querer el truco", "Accepting the truco"),
    stats: ["breakEven", "needed"],
    text: l(
      "Dividí 100 por el **doble** de lo que vale querido. Truco: 100 / 4 = 25 %. Retruco: 100 / 6 = 17 %. Vale cuatro: 100 / 8 = 12,5 %.",
      "Divide 100 by **twice** what it is worth accepted. Truco: 100 / 4 = 25%. Retruco: 100 / 6 = 17%. Vale cuatro: 100 / 8 = 12.5%.",
    ),
  },
  {
    name: l("Farolear", "Bluffing"),
    stats: ["bluff"],
    text: l(
      "Dividí 100 por **querido más no querido**. Truco: 100 / 3 = 33 %. Retruco: 100 / 5 = 20 %. Vale cuatro: 100 / 7 = 14 %.",
      "Divide 100 by **accepted plus not accepted**. Truco: 100 / 3 = 33%. Retruco: 100 / 5 = 20%. Vale cuatro: 100 / 7 = 14%.",
    ),
  },
  {
    name: l("Cantar truco con algo", "Singing truco with something"),
    stats: ["singMap"],
    text: l(
      "Hace falta 50 %. Por cada 10 % que se achica el rival, restá **8 %**, hasta 20 %.",
      "You need 50%. For each 10% the rival backs down, take away **8%**, up to 20%.",
    ),
  },
  {
    name: l("Ganar el partido", "Winning the match"),
    stats: ["score"],
    text: l(
      "Empatados es 50 %. Cada punto de ventaja suma **4 %** al empezar y **6 %** en 15 iguales, hasta cinco puntos.",
      "Level is 50%. Each point ahead adds **4%** at the start and **6%** at 15 all, up to five points.",
    ),
  },
];

export const thumbFor = (stat: StatKey): Thumb | undefined =>
  THUMBS.find((thumb) => thumb.stats.includes(stat));
