import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { buildSitemap } from "./build-sitemap";

describe("buildSitemap", () => {
    it("lists canonical www URLs including blog posts", () => {
        const sitemap = buildSitemap(["MineAuth"], ["hono-conf-2024"], ["ar6ozewf0n"]);
        const { window } = new JSDOM(sitemap, { contentType: "application/xml" });
        const locations = Array.from(window.document.getElementsByTagName("loc")).map((el) => el.textContent ?? "");
        const origins = new Set(locations.map((loc) => new URL(loc).origin));

        window.close();
        expect([...origins]).toEqual(["https://www.nikomaru.dev"]);
        expect(locations).toContain("https://www.nikomaru.dev/blog/ar6ozewf0n");
    });
});
