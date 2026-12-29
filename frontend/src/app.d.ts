// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
  namespace App {
    /** History entries of the setup screens' floating menus ($lib/setup/sheets), and of the
     * end's summaries: how many levels down it is (GameOver). */
    interface PageState {
      summaryDepth?: number;
      sheet?: string;
      sheetDepth?: number;
    }
  }
}

export {};
