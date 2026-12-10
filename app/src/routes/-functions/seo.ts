export const SITE_ORIGIN = "https://www.nikomaru.dev";
export const SITE_NAME = "Nikomaru Portfolio";
export const TWITTER_SITE = "@nikomaru0102";
export const DEFAULT_OG_IMAGE_PATH = "/icon/icon.png";

export interface PageHeadOptions {
    /** Locale-neutral pathname starting with `/` (e.g. `"/"`, `"/about"`, `"/projects/MineAuth"`). */
    path: string;
    locale: "en" | "ja";
    title: string;
    description: string;
    ogType?: "website" | "article";
    ogTitle?: string;
    ogImage?: string;
    ogImageAlt?: string;
    jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
}

export function toAbsoluteSiteUrl(pathOrUrl: string): string {
    if (/^https?:\/\//i.test(pathOrUrl)) {
        return pathOrUrl;
    }
    const normalizedPath = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
    return `${SITE_ORIGIN}${normalizedPath}`;
}

export function buildPageHead(options: PageHeadOptions) {
    const normalizedPath = options.path === "/" ? "/" : `/${options.path.replace(/^\/+|\/+$/g, "")}`;
    const enUrl = `${SITE_ORIGIN}${normalizedPath}`;
    const jaUrl = `${SITE_ORIGIN}${normalizedPath === "/" ? "/ja" : `/ja${normalizedPath}`}`;
    const canonicalUrl = options.locale === "ja" ? jaUrl : enUrl;
    const imageUrl = toAbsoluteSiteUrl(options.ogImage ?? DEFAULT_OG_IMAGE_PATH);
    const resolvedOgTitle = options.ogTitle ?? options.title;
    const resolvedImageAlt = options.ogImageAlt ?? resolvedOgTitle;

    return {
        meta: [
            { title: options.title },
            { name: "description", content: options.description },
            { property: "og:site_name", content: SITE_NAME },
            { property: "og:type", content: options.ogType ?? "website" },
            { property: "og:url", content: canonicalUrl },
            { property: "og:locale", content: options.locale === "ja" ? "ja_JP" : "en_US" },
            { property: "og:locale:alternate", content: options.locale === "ja" ? "en_US" : "ja_JP" },
            { property: "og:title", content: resolvedOgTitle },
            { property: "og:description", content: options.description },
            { property: "og:image", content: imageUrl },
            { property: "og:image:alt", content: resolvedImageAlt },
            { name: "twitter:card", content: options.ogImage ? "summary_large_image" : "summary" },
            { name: "twitter:site", content: TWITTER_SITE },
            { name: "twitter:title", content: resolvedOgTitle },
            { name: "twitter:description", content: options.description },
            { name: "twitter:image", content: imageUrl },
            { name: "twitter:image:alt", content: resolvedImageAlt },
        ],
        links: [
            { rel: "canonical", href: canonicalUrl },
            { rel: "alternate", hrefLang: "en", href: enUrl },
            { rel: "alternate", hrefLang: "ja", href: jaUrl },
            { rel: "alternate", hrefLang: "x-default", href: enUrl },
        ],
        ...(options.jsonLd
            ? {
                  scripts: [
                      {
                          type: "application/ld+json",
                          children: JSON.stringify(options.jsonLd)
                              .replace(/</g, "\\u003c")
                              .replace(/>/g, "\\u003e")
                              .replace(/&/g, "\\u0026"),
                      },
                  ],
              }
            : {}),
    };
}
