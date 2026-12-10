import { describe, expect, it } from "vitest";
import { urlPatternsWithFallback } from "../../i18n/translated-pathnames";
import { buildPageHead, toAbsoluteSiteUrl } from "./seo";

describe("toAbsoluteSiteUrl", () => {
    it("resolves relative paths against SITE_ORIGIN and leaves absolute URLs untouched", () => {
        expect(toAbsoluteSiteUrl("/assets/community.png")).toBe("https://www.nikomaru.dev/assets/community.png");
        expect(toAbsoluteSiteUrl("icon/icon.png")).toBe("https://www.nikomaru.dev/icon/icon.png");
        expect(toAbsoluteSiteUrl("https://cdn.example.com/image.png")).toBe("https://cdn.example.com/image.png");
    });
});

describe("buildPageHead", () => {
    it("builds canonical, hreflang, and default OGP metadata for root in en and ja", () => {
        const enHead = buildPageHead({
            path: "/",
            locale: "en",
            title: "Nikomaru - Full Stack Developer",
            description: "English description",
        });

        expect(enHead.links).toEqual([
            { rel: "canonical", href: "https://www.nikomaru.dev/" },
            { rel: "alternate", hrefLang: "en", href: "https://www.nikomaru.dev/" },
            { rel: "alternate", hrefLang: "ja", href: "https://www.nikomaru.dev/ja" },
            { rel: "alternate", hrefLang: "x-default", href: "https://www.nikomaru.dev/" },
        ]);
        expect(enHead.meta).toContainEqual({ property: "og:locale", content: "en_US" });
        expect(enHead.meta).toContainEqual({ property: "og:image", content: "https://www.nikomaru.dev/icon/icon.png" });
        expect(enHead.meta).toContainEqual({ name: "twitter:card", content: "summary" });
        expect(enHead.scripts).toBeUndefined();

        const jaHead = buildPageHead({
            path: "/",
            locale: "ja",
            title: "Nikomaru - Full Stack Developer",
            description: "日本語の説明",
        });

        expect(jaHead.links).toContainEqual({ rel: "canonical", href: "https://www.nikomaru.dev/ja" });
        expect(jaHead.meta).toContainEqual({ property: "og:locale", content: "ja_JP" });
    });

    it("resolves relative ogImage to an absolute URL and escapes JSON-LD scripts", () => {
        const head = buildPageHead({
            path: "/projects/MineAuth",
            locale: "en",
            title: "MineAuth - Project | Nikomaru Portfolio",
            ogTitle: "MineAuth",
            description: "OAuth 2 / OIDC plugin",
            ogType: "article",
            ogImage: "/assets/community-123.png",
            ogImageAlt: "MineAuth Community",
            jsonLd: {
                "@context": "https://schema.org",
                name: "</script><script>alert(1)</script>",
            },
        });

        expect(head.links).toContainEqual({
            rel: "canonical",
            href: "https://www.nikomaru.dev/projects/MineAuth",
        });
        expect(head.meta).toContainEqual({ property: "og:type", content: "article" });
        expect(head.meta).toContainEqual({
            property: "og:image",
            content: "https://www.nikomaru.dev/assets/community-123.png",
        });
        expect(head.meta).toContainEqual({ name: "twitter:card", content: "summary_large_image" });
        expect(head.scripts?.[0]?.children).toContain("\\u003c/script\\u003e");
    });
});

describe("urlPatternsWithFallback", () => {
    it("places ja before en in every pattern so /ja/* routes are never misclassified as en", () => {
        for (const pattern of urlPatternsWithFallback) {
            const locales = pattern.localized.map(([locale]) => locale);
            expect(locales.indexOf("ja")).toBeLessThan(locales.indexOf("en"));
        }
    });
});
