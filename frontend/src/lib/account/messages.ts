/** The accounts' texts, beside them so that a build without accounts has none (left-out.ts). */
import { gameMessages, type Keys } from "$lib/messages/game";

const messages = gameMessages({
  es: {
    "account.enter": "Entrá para jugar",
    "account.why":
      "Con tu cuenta de Google, tus fósforos y lo que comprás con ellos quedan guardados y te siguen a otro teléfono. Después podés jugar sin conexión.",
    "account.privacy":
      "Guardamos un número que Google le da a tu cuenta, tus fósforos y tus cosas. Ni tu nombre ni tu correo.",
    "account.signIn": "Entrar con Google",
    "account.in":
      "Entraste con Google: tus fósforos y tus cosas están guardados en tu cuenta. Para gastarlos hace falta conexión.",
    "account.failed": "No se pudo entrar. Fijate que tengas conexión y probá de nuevo.",
    "account.signOut": "Cerrar sesión",
    "account.erase": "Borrar la cuenta",
    "account.eraseSure":
      "Se borran para siempre tu cuenta, sus fósforos y lo que compraste con ellos, en todos tus teléfonos.",
    "account.eraseDo": "Borrar todo",
    "account.eraseNo": "No borrar",
    "account.erased": "Tu cuenta se borró.",
    "account.eraseFailed": "No se pudo borrar. Probá de nuevo con conexión.",
    "account.offline":
      "Sin conexión no se pueden gastar los fósforos de tu cuenta. Probá de nuevo.",
    "account.refused": "No se pudo comprar: tus fósforos o el precio cambiaron. Fijate de nuevo.",
    "account.over": "Se cerró la sesión de tu cuenta. Entrá de nuevo para seguir.",
  },
  en: {
    "account.enter": "Sign in to play",
    "account.why":
      "With your Google account, your matchsticks and what you buy with them are kept safe and follow you to another phone. After that you can play offline.",
    "account.privacy":
      "We keep a number Google gives your account, your matchsticks and your things. Not your name or your email.",
    "account.signIn": "Sign in with Google",
    "account.in":
      "You're signed in with Google: your matchsticks and your things are kept in your account. Spending them needs a connection.",
    "account.failed": "You couldn't be signed in. Check your connection and try again.",
    "account.signOut": "Sign out",
    "account.erase": "Delete the account",
    "account.eraseSure":
      "Your account, its matchsticks and what you bought with them are deleted for good, on all your phones.",
    "account.eraseDo": "Delete it all",
    "account.eraseNo": "Don't delete",
    "account.erased": "Your account was deleted.",
    "account.eraseFailed": "It couldn't be deleted. Try again when you're online.",
    "account.offline": "Your account's matchsticks can't be spent without a connection. Try again.",
    "account.refused": "It wasn't bought: your matchsticks or the price changed. Look again.",
    "account.over": "You were signed out of your account. Sign in again to go on.",
  },
});
export default messages;

declare global {
  interface GameMessages extends Keys<typeof messages> {}
}
