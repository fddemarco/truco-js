/**
 * Sharing a table's link: the system's share sheet where there is one (phones, most
 * browsers), else the clipboard.
 */
export type Shared = "shared" | "copied" | "failed";

export async function copyLink(url: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(url);
    return true;
  } catch {
    // No clipboard API (a page served over plain http on the local network): the old way.
    const input = document.createElement("input");
    input.value = url;
    document.body.append(input);
    input.select();
    const copied = document.execCommand?.("copy") ?? false;
    input.remove();
    return copied;
  }
}

export async function shareLink(text: string, url: string): Promise<Shared> {
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({ text, url });
      return "shared";
    } catch (e) {
      // Closing the share sheet is no error; any other failure copies the link instead.
      if ((e as DOMException)?.name === "AbortError") return "shared";
    }
  }
  return (await copyLink(url)) ? "copied" : "failed";
}
