import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { APP_LOGO, APP_NAME, COPYRIGHT } from "./app";

describe("the app's name", () => {
  it("is the same in the installed app, the page's metadata and the logo", () => {
    const manifest = JSON.parse(readFileSync("static/manifest.webmanifest", "utf8"));
    expect([manifest.name, manifest.short_name]).toEqual([APP_NAME, APP_NAME]);

    const html = new DOMParser().parseFromString(readFileSync("src/app.html", "utf8"), "text/html");
    for (const name of ["apple-mobile-web-app-title", "og:site_name", "og:title"]) {
      const meta = html.querySelector(`meta[name="${name}"], meta[property="${name}"]`);
      expect(meta?.getAttribute("content")).toBe(APP_NAME);
    }

    expect(readFileSync(`static${APP_LOGO}`, "utf8")).toContain(`<title>${APP_NAME}</title>`);
  });

  it("keeps the installed app's id, or phones would take it for another app", () => {
    const manifest = JSON.parse(readFileSync("static/manifest.webmanifest", "utf8"));
    expect(manifest.id).toBe("/");
  });

  it("gives a new icon a new address, or Chrome would keep the old one on installed apps", () => {
    const manifest = JSON.parse(readFileSync("static/manifest.webmanifest", "utf8"));
    const listed = manifest.icons.map((icon: { src: string }) => icon.src);
    expect(listed.map((src: string) => src.replace("/icons/", "")).sort()).toEqual(
      readdirSync("static/icons").sort(),
    );
    for (const src of listed) {
      const image = readFileSync(`static${src}`);
      expect(src).toContain(`.${createHash("sha256").update(image).digest("hex").slice(0, 8)}.png`);
    }
  });
});

describe("the copyright", () => {
  it("names the same owner in the app and in both languages of the license", () => {
    const license = readFileSync("../LICENSE", "utf8");
    expect(license).toContain(`Copyright ${COPYRIGHT}. All rights reserved.`);
    expect(license).toContain(`Copyright ${COPYRIGHT}. Todos los derechos reservados.`);
  });
});
