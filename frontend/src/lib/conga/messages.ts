/** The texts that are only this game's ($lib/messages/game). Game terms stay in Spanish. */
import { gameMessages, type Keys } from "$lib/messages/game";

const messages = gameMessages({
  es: {
    "conga.end.chinchon": "Conga",
    "conga.end.chinchonText": "{name} hizo conga",
    "hub.conga":
      "La hermana rebelde del chinchón: el as de oros es comodín y siete en escalera ganan todo.",
    "conga.title": "Conga",
    "conga.rules": "Reglamento",
    "conga.deckHint.40": "El as de oros es el comodín",
    "conga.deckHint.48": "Con 8 y 9; el as de oros es el comodín",
    "conga.deckHint.50": "Con dos comodines pintados",
    "conga.rejoinHint": "El que queda afuera vuelve una vez, si siguen al menos dos.",
    "conga.noRejoin": "sin reenganche",
    "conga.cut": "¡Conga!",
    "conga.won": "¡Conga de {name}!",
    "conga.open": "Sos mano: tirá una carta para abrir el pozo",
    "conga.blocked.first_round": "Elegí una para tirar: en la primera vuelta no se corta",
    "conga.blocked.jokers": "Elegí una para tirar: con los dos comodines no se corta",
    "conga.blocked.limit": "Elegí una para tirar: si cortás ahora, pasás el límite",
  },
  en: {
    "conga.end.chinchon": "Conga",
    "conga.end.chinchonText": "{name} made a conga",
    "hub.conga":
      "Chinchón's rebel sister: the ace of coins is the joker, and seven in a row win it all.",
    "conga.title": "Conga",
    "conga.rules": "Rules",
    "conga.deckHint.40": "The ace of coins is the joker",
    "conga.deckHint.48": "With 8s and 9s; the ace of coins is the joker",
    "conga.deckHint.50": "With two painted jokers",
    "conga.rejoinHint": "Whoever goes out comes back once, if at least two are still in.",
    "conga.noRejoin": "no rejoin",
    "conga.cut": "Conga!",
    "conga.won": "Conga for {name}!",
    "conga.open": "You are the opener: throw a card to open the pile",
    "conga.blocked.first_round": "Pick one to throw: nobody cuts in the first round",
    "conga.blocked.jokers": "Pick one to throw: you can't cut holding both jokers",
    "conga.blocked.limit": "Pick one to throw: cutting now would put you over the limit",
  },
});
export default messages;

declare global {
  interface GameMessages extends Keys<typeof messages> {}
}
