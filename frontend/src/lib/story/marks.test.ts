import { render } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import messages from "$lib/truco/messages";
import Marked from "./Marked.svelte";
import { parts, plain } from "./marks";

describe("the marks in what the story says", () => {
  it("are bold for what is sung and italics for the other words", () => {
    expect(parts("Sing **envido** in the *mano*.")).toEqual([
      { as: null, text: "Sing " },
      { as: "strong", text: "envido" },
      { as: null, text: " in the " },
      { as: "em", text: "mano" },
      { as: null, text: "." },
    ]);
    expect(plain("**No quiero.**")).toBe("No quiero.");
    expect(parts("")).toEqual([]);
  });

  it("are all closed, and only in the English", () => {
    for (const [key, text] of Object.entries(messages.en))
      expect(plain(text), key).not.toMatch(/\*/);
    for (const [key, text] of Object.entries(messages.es)) expect(text, key).not.toMatch(/\*/);
  });

  it("are drawn with the spaces around them, whole from the first letter", () => {
    const { container } = render(Marked, { text: "Sing **envido** now", written: 8 });
    expect(container.textContent).toBe("Sing envido now");
    expect(container.querySelector("strong")?.textContent).toBe("envido");
    const hidden = [...container.querySelectorAll(".unwritten")].map((e) => e.textContent);
    expect(hidden.join("")).toBe("ido now");
  });
});
