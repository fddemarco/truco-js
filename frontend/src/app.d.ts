// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
  namespace App {
    /** History entries of the setup screens' floating menus ($lib/setup/sheets). */
    interface PageState {
      sheet?: string;
      sheetDepth?: number;
    }
  }
}

export {};
