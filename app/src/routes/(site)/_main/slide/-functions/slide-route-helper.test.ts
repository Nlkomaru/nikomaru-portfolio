import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import {
    buildSlideHeadTags,
    buildSlideSeoMetadata,
    isSlideTopHtmlResponse,
    isStaticAsset,
    normalizeSlideTitle,
    resolveSlideR2Url,
    shouldRemoveSlideHeadLink,
    shouldRemoveSlideHeadMeta,
} from "./slide-route-helper";

const r2PublicUrl = "https://r2.example.com/";

describe("resolveSlideR2Url", () => {
    it("resolves a slide top path to its index html", () => {
        expect(resolveSlideR2Url(r2PublicUrl, "introducing-react", ["introducing-react"])).toBe(
            "https://r2.example.com/introducing-react/index.html",
        );
    });

    it("resolves numeric slide page paths to the slide index html", () => {
        expect(resolveSlideR2Url(r2PublicUrl, "introducing-react/12", ["introducing-react", "12"])).toBe(
            "https://r2.example.com/introducing-react/index.html",
        );
    });

    it("passes static asset paths through to R2", () => {
        expect(
            resolveSlideR2Url(r2PublicUrl, "introducing-react/assets/style.css", [
                "introducing-react",
                "assets",
                "style.css",
            ]),
        ).toBe("https://r2.example.com/introducing-react/assets/style.css");
    });

    it("resolves exported pdf paths to the pdf inside the slide directory", () => {
        expect(
            resolveSlideR2Url(r2PublicUrl, "introducing-react-slidev-exported.pdf", [
                "introducing-react-slidev-exported.pdf",
            ]),
        ).toBe("https://r2.example.com/introducing-react-/slidev-exported.pdf");
    });
});

describe("isStaticAsset", () => {
    it.each(["image/png", "text/css; charset=utf-8", "application/javascript", "font/woff2"])(
        "detects %s as a static asset",
        (contentType) => {
            expect(isStaticAsset(contentType)).toBe(true);
        },
    );

    it.each(["text/html", "application/json", "text/plain"])("does not detect %s as a static asset", (contentType) => {
        expect(isStaticAsset(contentType)).toBe(false);
    });
});

describe("isSlideTopHtmlResponse", () => {
    it("detects top html for slide root and numeric page paths", () => {
        expect(isSlideTopHtmlResponse("text/html", true, ["introducing-react"])).toBe(true);
        expect(isSlideTopHtmlResponse("text/html; charset=utf-8", true, ["introducing-react", "12"])).toBe(true);
    });

    it("rejects non-html, failed, and asset paths", () => {
        expect(isSlideTopHtmlResponse("application/javascript", true, ["introducing-react"])).toBe(false);
        expect(isSlideTopHtmlResponse("text/html", false, ["introducing-react"])).toBe(false);
        expect(isSlideTopHtmlResponse("text/html", true, ["introducing-react", "assets", "style.css"])).toBe(false);
    });
});

describe("normalizeSlideTitle", () => {
    it("drops default Slidev titles and trailing Slidev suffixes", () => {
        expect(normalizeSlideTitle("Slidev")).toBeUndefined();
        expect(normalizeSlideTitle("  slidev  ")).toBeUndefined();
        expect(normalizeSlideTitle("Hono Conference 2024 参加記 - Slidev")).toBe("Hono Conference 2024 参加記");
        expect(normalizeSlideTitle("Deck Title | Slidev")).toBe("Deck Title");
        expect(normalizeSlideTitle("")).toBeUndefined();
        expect(normalizeSlideTitle(undefined)).toBeUndefined();
    });

    it("preserves titles that mention Slidev as part of the topic", () => {
        expect(normalizeSlideTitle("Slidevでスライドを作る")).toBe("Slidevでスライドを作る");
    });
});

describe("buildSlideSeoMetadata", () => {
    it("builds Japanese SEO metadata from presentation info, tags, and pictures", () => {
        const meta = buildSlideSeoMetadata("hono-conf-2024", {
            id: "hono-conf-2024",
            title: "Hono Conference 2024 参加記 - Slidev",
            created: "2024-10-01",
            lastUpdated: "2024-10-05",
            type: "public",
            tags: ["Hono", "Cloudflare"],
            presentation: {
                date: "2024-10-02",
                name: "Hono Conference 2024",
                url: "https://example.com",
            },
            pictures: [{ path: "/picture/1.png" }],
        });

        expect(meta).toEqual({
            slideTitle: "Hono Conference 2024 参加記",
            documentTitle: "Nikomaru Slide - Hono Conference 2024 参加記",
            description: "Hono Conference 2024 参加記 — Hono Conference 2024 (2024-10-02) | Nikomaru",
            lang: "ja",
            canonicalUrl: "https://www.nikomaru.dev/slide/hono-conf-2024",
            ogImageUrl: "https://www.nikomaru.dev/slide/hono-conf-2024/picture/1.png",
            faviconPath: "/favicon.ico",
            noIndex: false,
            publishedTime: "2024-10-02",
            modifiedTime: "2024-10-05",
            tags: ["Hono", "Cloudflare"],
        });
    });

    it("falls back to slideId and marks draft/private slides as noindex", () => {
        const fallback = buildSlideSeoMetadata("my deck", undefined);
        expect(fallback.slideTitle).toBe("my deck");
        expect(fallback.documentTitle).toBe("Nikomaru Slide - my deck");
        expect(fallback.lang).toBe("en");
        expect(fallback.canonicalUrl).toBe("https://www.nikomaru.dev/slide/my%20deck");
        expect(fallback.ogImageUrl).toBe("https://www.nikomaru.dev/slide/my%20deck/picture/1.png");
        expect(fallback.noIndex).toBe(false);

        const draft = buildSlideSeoMetadata("draft-deck", {
            id: "draft-deck",
            title: "Slidev",
            type: "draft",
            tags: ["React"],
        });
        expect(draft.slideTitle).toBe("draft-deck");
        expect(draft.noIndex).toBe(true);
        expect(draft.description).toBe("draft-deck (React) | Presentation slides by Nikomaru");
    });
});

describe("shouldRemoveSlideHeadMeta and shouldRemoveSlideHeadLink", () => {
    it("removes Slidev-managed meta and icon/canonical links while keeping app assets", () => {
        expect(shouldRemoveSlideHeadMeta(null, "og:title")).toBe(true);
        expect(shouldRemoveSlideHeadMeta(null, "site_name")).toBe(true);
        expect(shouldRemoveSlideHeadMeta("twitter:title", null)).toBe(true);
        expect(shouldRemoveSlideHeadMeta("description", null)).toBe(true);
        expect(shouldRemoveSlideHeadMeta("viewport", null)).toBe(false);
        expect(shouldRemoveSlideHeadMeta(null, "slidev:version")).toBe(false);

        expect(shouldRemoveSlideHeadLink("icon")).toBe(true);
        expect(shouldRemoveSlideHeadLink("shortcut icon")).toBe(true);
        expect(shouldRemoveSlideHeadLink("canonical")).toBe(true);
        expect(shouldRemoveSlideHeadLink("stylesheet")).toBe(false);
        expect(shouldRemoveSlideHeadLink("modulepreload")).toBe(false);
        expect(shouldRemoveSlideHeadLink(null)).toBe(false);
    });
});

describe("buildSlideHeadTags", () => {
    it("emits canonical, favicon, OGP, Twitter, JSON-LD, and safely escapes special characters", () => {
        const meta = buildSlideSeoMetadata("xss-test", {
            id: "xss-test",
            title: 'Title </script><script>alert("x")</script>',
            type: "public",
            tags: ["Security"],
        });
        const html = buildSlideHeadTags(meta);

        expect(html).toContain('<link rel="icon" href="/favicon.ico" sizes="any">');
        expect(html).toContain('<link rel="canonical" href="https://www.nikomaru.dev/slide/xss-test">');
        expect(html).toContain('property="og:site_name" content="Nikomaru Portfolio"');
        expect(html).not.toContain('property="site_name"');
        expect(html).toContain('type="application/ld+json"');
        expect(html).not.toContain('</script><script>alert("x")');
        expect(html).toContain("\\u003c/script\\u003e");
    });

    it("emits noindex and omits JSON-LD for draft slides", () => {
        const meta = buildSlideSeoMetadata("draft-slide", {
            id: "draft-slide",
            title: "Draft Deck",
            type: "draft",
        });
        const html = buildSlideHeadTags(meta);

        expect(html).toContain('<meta name="robots" content="noindex, nofollow">');
        expect(html).not.toContain('type="application/ld+json"');
    });

    it("keeps document.title pinned when client code overwrites it to Slidev", async () => {
        const meta = buildSlideSeoMetadata("moripa-infra-restruct", {
            id: "moripa-infra-restruct",
            title: "マイクラサーバーのインフラを再構築した",
            type: "public",
        });
        const headTags = buildSlideHeadTags(meta);
        const dom = new JSDOM(`<!DOCTYPE html><html><head>${headTags}</head><body></body></html>`, {
            runScripts: "dangerously",
        });

        try {
            expect(dom.window.document.title).toBe("Nikomaru Slide - マイクラサーバーのインフラを再構築した");
            dom.window.document.title = "Slidev";
            await new Promise((resolve) => setTimeout(resolve, 20));
            expect(dom.window.document.title).toBe("Nikomaru Slide - マイクラサーバーのインフラを再構築した");
        } finally {
            dom.window.close();
        }
    });
});
