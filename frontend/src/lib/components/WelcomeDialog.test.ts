import { fireEvent, render, screen } from "@testing-library/svelte";
import { expect, it, vi } from "vitest";
import { profile } from "$lib/profile.svelte";
import WelcomeDialog from "./WelcomeDialog.svelte";

it("needs a name, then saves it with the chosen character and goes on", async () => {
  const onDone = vi.fn(() => expect(profile.name).toBe("Ana"));
  render(WelcomeDialog, { onDone });
  const start = screen.getByRole("button", { name: "Sentarme" }) as HTMLButtonElement;
  expect(start.disabled).toBe(true);
  // What is won in the story isn't shown yet: only the button is after the ten avatars.
  expect(screen.queryByText("Modo Historia")).toBeNull();
  await fireEvent.input(screen.getByRole("textbox"), { target: { value: "  Ana " } });
  await fireEvent.click(screen.getByRole("button", { name: /Fanfarrón/ }));
  await fireEvent.click(start);
  expect(profile).toMatchObject({ name: "Ana", character: "fanfarron" });
  expect(onDone).toHaveBeenCalledOnce();
});
