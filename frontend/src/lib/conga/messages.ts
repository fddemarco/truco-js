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
    "conga.reengancheHint": "El que queda afuera vuelve una vez, si siguen al menos dos.",
    "conga.noReenganche": "sin reenganche",
    "conga.cut": "¡Conga!",
    "conga.won": "¡Conga de {name}!",
    "conga.open": "Sos mano: tirá una carta para abrir el pozo",
    "conga.blocked.vuelta": "Elegí una para tirar: en la primera vuelta no se corta",
    "conga.blocked.comodines": "Elegí una para tirar: con los dos comodines no se corta",
    "conga.blocked.limite": "Elegí una para tirar: si cortás ahora, pasás el límite",
  },
  en: {
    "conga.end.chinchon": "Conga",
    "conga.end.chinchonText": "{name} made a conga",
    "hub.conga":
      "Chinchón's rebel sister: the as de oros is the comodín, and seven in a row win it all.",
    "conga.title": "Conga",
    "conga.rules": "Rules",
    "conga.deckHint.40": "The as de oros is the comodín",
    "conga.deckHint.48": "With 8s and 9s; the as de oros is the comodín",
    "conga.deckHint.50": "With two painted comodines",
    "conga.reengancheHint": "Whoever goes out comes back once, if at least two are still in.",
    "conga.noReenganche": "no reenganche",
    "conga.cut": "Conga!",
    "conga.won": "Conga for {name}!",
    "conga.open": "You are the mano: throw a card to open the pozo",
    "conga.blocked.vuelta": "Pick one to throw: nobody cuts in the first round",
    "conga.blocked.comodines": "Pick one to throw: you can't cut holding both comodines",
    "conga.blocked.limite": "Pick one to throw: cutting now would put you over the limit",
  },
});
export default messages;

declare global {
  interface GameMessages extends Keys<typeof messages> {}
}
