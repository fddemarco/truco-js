// Stand-ins for `$app/navigation` and `$app/state` in tests: `pushState` keeps the floating
// menus' history entries (sheets.ts), and the browser's `history` pops them.
const stack: App.PageState[] = [{}];

export const page = $state<{ url: URL; state: App.PageState }>({
  url: new URL("http://x/truco/local"),
  state: {},
});

export function pushState(_: string, state: App.PageState): void {
  stack.push(state);
  page.state = state;
}

export function resetNav(): void {
  stack.splice(0, stack.length, {});
  page.state = {};
  history.go = (delta = 0) => {
    stack.splice(Math.max(1, stack.length + delta));
    page.state = stack[stack.length - 1];
  };
  history.back = () => history.go(-1);
}
