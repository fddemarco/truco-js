/** The texts that are only this game's ($lib/messages/game). Game terms stay in Spanish. */
import { gameMessages, type Keys } from "$lib/messages/game";

const messages = gameMessages({
  es: {
    "hub.truco": "Con un cuatro en la mano y cara de tener el ancho.",
  },
  en: {
    "hub.truco": "Holding a four and looking like it's the ace of swords.",
  },
});
export default messages;

declare global {
  interface GameMessages extends Keys<typeof messages> {}
}
