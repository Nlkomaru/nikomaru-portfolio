export const CANONICAL_SITE_ORIGIN = "https://www.nikomaru.dev";
export const SITE_NAME = "Nikomaru Portfolio";
export const SLIDE_TITLE_PREFIX = "Nikomaru Slide";
export const AUTHOR_NAME = "Nikomaru";
export const TWITTER_SITE = "@nikomaru0102";
export const DEFAULT_FAVICON_PATH = "/favicon.ico";

const MANAGED_META_NAMES = new Set([
    "description",
    "author",
    "keywords",
    "robots",
    "twitter:card",
    "twitter:title",
    "twitter:description",
    "twitter:image",
    "twitter:image:alt",
    "twitter:site",
]);

const MANAGED_META_PROPERTIES = new Set([
    "og:url",
    "og:type",
    "og:site_name",
    "site_name",
    "og:title",
    "og:description",
    "og:image",
    "og:image:alt",
    "og:image:width",
    "og:image:height",
    "article:published_time",
    "article:modified_time",
]);

export interface SlideMetadataInput {
    id: string;
    title: string;
    created?: string;
    lastUpdated?: string;
    type?: "draft" | "public" | "private";
    tags?: string[];
    presentation?: null | {
        date?: string;
        name?: string;
        url?: string;
    };
    pictures?: Array<{
        path: string;
    }>;
}

export interface SlideSeoMetadata {
    slideTitle: string;
    documentTitle: string;
    description: string;
    lang: "ja" | "en";
    canonicalUrl: string;
    ogImageUrl: string;
    faviconPath: string;
    noIndex: boolean;
    publishedTime?: string;
    modifiedTime?: string;
    tags: string[];
}

export function normalizeR2PublicUrl(r2PublicUrl: string): string {
    return r2PublicUrl.endsWith("/") ? r2PublicUrl : `${r2PublicUrl}/`;
}

export function resolveSlideR2Url(r2PublicUrl: string, splat: string, segments: string[]): string {
    const baseUrl = normalizeR2PublicUrl(r2PublicUrl);
    // /slide/:id → :id/index.html
    if (segments.length === 1) {
        if (segments[0].endsWith("slidev-exported.pdf")) {
            return `${baseUrl}${segments[0].replace("slidev-exported.pdf", "/slidev-exported.pdf")}`;
        }
        return `${baseUrl}${splat}/index.html`;
    }

    // /slide/:id/:pageNum → :id/index.html（SPA内ページ遷移）
    if (isSlidePagePath(segments)) {
        return `${baseUrl}${segments[0]}/index.html`;
    }

    return `${baseUrl}${splat}`;
}

export function isStaticAsset(contentType: string): boolean {
    return (
        contentType.startsWith("image/") ||
        contentType.includes("css") ||
        contentType.includes("javascript") ||
        contentType.includes("font")
    );
}

export function isSlideTopHtmlResponse(contentType: string, responseOk: boolean, segments: string[]): boolean {
    return contentType.includes("text/html") && responseOk && (segments.length === 1 || isSlidePagePath(segments));
}

function isSlidePagePath(segments: string[]): boolean {
    return segments.length === 2 && !Number.isNaN(Number(segments[1]));
}

// Slidev のデフォルトタイトルや "- Slidev" サフィックスを除去する。
export function normalizeSlideTitle(rawTitle: string | undefined): string | undefined {
    if (!rawTitle) {
        return undefined;
    }
    const cleaned = rawTitle
        .trim()
        .replace(/\s*[-–—|]\s*Slidev$/i, "")
        .trim();
    if (!cleaned || /^slidev$/i.test(cleaned)) {
        return undefined;
    }
    return cleaned;
}

export function buildSlideSeoMetadata(slideId: string, slideInfo: SlideMetadataInput | undefined): SlideSeoMetadata {
    const slideTitle = normalizeSlideTitle(slideInfo?.title) ?? slideId;
    const documentTitle = `${SLIDE_TITLE_PREFIX} - ${slideTitle}`;
    const presentationName = slideInfo?.presentation?.name?.trim();
    const presentationDate = slideInfo?.presentation?.date?.trim();
    const lang: "ja" | "en" = /[\u3040-\u30ff\u3400-\u9fff]/.test(`${slideTitle} ${presentationName ?? ""}`)
        ? "ja"
        : "en";

    const encodedSlideId = encodeURIComponent(slideId);
    const canonicalUrl = `${CANONICAL_SITE_ORIGIN}/slide/${encodedSlideId}`;
    const thumbnailPath = slideInfo?.pictures?.[0]?.path?.replace(/^\/+/, "") || "picture/1.png";
    const ogImageUrl = `${CANONICAL_SITE_ORIGIN}/slide/${encodedSlideId}/${thumbnailPath}`;
    const tags = (slideInfo?.tags ?? []).map((tag) => tag.trim()).filter(Boolean);

    let description: string;
    if (presentationName) {
        description = `${slideTitle} — ${presentationName}${presentationDate ? ` (${presentationDate})` : ""} | ${AUTHOR_NAME}`;
    } else if (tags.length > 0) {
        description = `${slideTitle} (${tags.join(", ")}) | Presentation slides by ${AUTHOR_NAME}`;
    } else {
        description = `${slideTitle} | Presentation slides by ${AUTHOR_NAME}`;
    }

    return {
        slideTitle,
        documentTitle,
        description,
        lang,
        canonicalUrl,
        ogImageUrl,
        faviconPath: DEFAULT_FAVICON_PATH,
        noIndex: slideInfo?.type === "draft" || slideInfo?.type === "private",
        publishedTime: presentationDate || slideInfo?.created?.trim() || undefined,
        modifiedTime: slideInfo?.lastUpdated?.trim() || undefined,
        tags,
    };
}

export function shouldRemoveSlideHeadMeta(name: string | null, property: string | null): boolean {
    const normalizedName = name?.trim().toLowerCase();
    if (normalizedName && MANAGED_META_NAMES.has(normalizedName)) {
        return true;
    }
    const normalizedProperty = property?.trim().toLowerCase();
    return Boolean(normalizedProperty && MANAGED_META_PROPERTIES.has(normalizedProperty));
}

export function shouldRemoveSlideHeadLink(rel: string | null): boolean {
    if (!rel) {
        return false;
    }
    const tokens = rel.trim().toLowerCase().split(/\s+/);
    return tokens.includes("icon") || tokens.includes("canonical");
}

// HTML属性に安全に埋め込むためのエスケープ処理。
export function escapeHtmlAttribute(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

// インライン <script> 内の </script> ブレイクアウトや特殊改行文字を防ぐ。
export function escapeInlineScriptJson(value: unknown): string {
    return JSON.stringify(value)
        .replace(/</g, "\\u003c")
        .replace(/>/g, "\\u003e")
        .replace(/&/g, "\\u0026")
        .replace(/\u2028/g, "\\u2028")
        .replace(/\u2029/g, "\\u2029");
}

export function buildSlideHeadTags(meta: SlideSeoMetadata): string {
    const tags = [
        `<title>${escapeHtmlAttribute(meta.documentTitle)}</title>`,
        `<link rel="icon" href="${escapeHtmlAttribute(meta.faviconPath)}" sizes="any">`,
        `<link rel="canonical" href="${escapeHtmlAttribute(meta.canonicalUrl)}">`,
        `<meta name="description" content="${escapeHtmlAttribute(meta.description)}">`,
        `<meta name="author" content="${escapeHtmlAttribute(AUTHOR_NAME)}">`,
        ...(meta.tags.length > 0
            ? [`<meta name="keywords" content="${escapeHtmlAttribute(meta.tags.join(", "))}">`]
            : []),
        ...(meta.noIndex ? [`<meta name="robots" content="noindex, nofollow">`] : []),
        `<meta property="og:url" content="${escapeHtmlAttribute(meta.canonicalUrl)}">`,
        `<meta property="og:type" content="article">`,
        `<meta property="og:site_name" content="${escapeHtmlAttribute(SITE_NAME)}">`,
        `<meta property="og:title" content="${escapeHtmlAttribute(meta.slideTitle)}">`,
        `<meta property="og:description" content="${escapeHtmlAttribute(meta.description)}">`,
        `<meta property="og:image" content="${escapeHtmlAttribute(meta.ogImageUrl)}">`,
        `<meta property="og:image:alt" content="${escapeHtmlAttribute(meta.slideTitle)}">`,
        `<meta property="og:image:width" content="1920">`,
        `<meta property="og:image:height" content="1080">`,
        ...(meta.publishedTime
            ? [`<meta property="article:published_time" content="${escapeHtmlAttribute(meta.publishedTime)}">`]
            : []),
        ...(meta.modifiedTime
            ? [`<meta property="article:modified_time" content="${escapeHtmlAttribute(meta.modifiedTime)}">`]
            : []),
        `<meta name="twitter:card" content="summary_large_image">`,
        `<meta name="twitter:site" content="${escapeHtmlAttribute(TWITTER_SITE)}">`,
        `<meta name="twitter:title" content="${escapeHtmlAttribute(meta.slideTitle)}">`,
        `<meta name="twitter:description" content="${escapeHtmlAttribute(meta.description)}">`,
        `<meta name="twitter:image" content="${escapeHtmlAttribute(meta.ogImageUrl)}">`,
        `<meta name="twitter:image:alt" content="${escapeHtmlAttribute(meta.slideTitle)}">`,
    ];

    if (!meta.noIndex) {
        const jsonLd: Record<string, unknown> = {
            "@context": "https://schema.org",
            "@type": "PresentationDigitalDocument",
            name: meta.slideTitle,
            description: meta.description,
            url: meta.canonicalUrl,
            image: meta.ogImageUrl,
            author: {
                "@type": "Person",
                name: AUTHOR_NAME,
                url: CANONICAL_SITE_ORIGIN,
            },
            ...(meta.publishedTime ? { datePublished: meta.publishedTime } : {}),
            ...(meta.modifiedTime ? { dateModified: meta.modifiedTime } : {}),
            ...(meta.tags.length > 0 ? { keywords: meta.tags.join(", ") } : {}),
        };
        tags.push(`<script type="application/ld+json">${escapeInlineScriptJson(jsonLd)}</script>`);
    }

    // Slidev のクライアント側 useHead がマウント時に document.title を "Slidev" に戻すのを防ぐ。
    const titleGuardScript = `(function(){var t=${escapeInlineScriptJson(meta.documentTitle)};var d=document;var el=null;var o=new MutationObserver(sync);function sync(){if(d.title!==t)d.title=t;var cur=d.querySelector("title");if(cur&&cur!==el){el=cur;o.observe(el,{childList:true,characterData:true,subtree:true})}}if(d.head)o.observe(d.head,{childList:true});sync()})();`;
    tags.push(`<script>${titleGuardScript}</script>`);

    return tags.join("");
}
