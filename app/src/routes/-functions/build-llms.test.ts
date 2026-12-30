import { describe, expect, it } from "vitest";
import { buildLlmsTxt } from "./build-llms";

describe("buildLlmsTxt", () => {
    it("renders projects, talks, and blog entries with markdown URLs", () => {
        const txt = buildLlmsTxt({
            projectSlugs: ["MineAuth"],
            slides: [{ id: "deck-1", title: "Deck", presentationName: "Conf" }],
            blogPosts: [{ slug: "ar6ozewf0n", title: "カメラを買ったよ", created: "2026-02-22" }],
        });
        expect(txt).toContain("# Nikomaru Portfolio");
        expect(txt).toContain("- [MineAuth](https://www.nikomaru.dev/projects/MineAuth)");
        expect(txt).toContain("- [Deck](https://www.nikomaru.dev/slide/deck-1) (Conf)");
        expect(txt).toContain(
            "- [カメラを買ったよ](https://www.nikomaru.dev/blog/ar6ozewf0n): 2026-02-22 — Markdown: https://www.nikomaru.dev/blog/ar6ozewf0n.md",
        );
    });
});
