import { env } from "cloudflare:workers";
import { createFileRoute } from "@tanstack/react-router";
import {
    buildSlideHeadTags,
    buildSlideSeoMetadata,
    isSlideTopHtmlResponse,
    isStaticAsset,
    normalizeR2PublicUrl,
    resolveSlideR2Url,
    type SlideMetadataInput,
    shouldRemoveSlideHeadLink,
    shouldRemoveSlideHeadMeta,
} from "./-functions/slide-route-helper";

const STATIC_CACHE_CONTROL = "public, max-age=86400, s-maxage=604800";

// R2 上の slide-info-list.json から該当スライドのメタデータを取得する。
// 取得失敗時もフォールバックのタイトル・OGP・favicon を差し込めるように undefined を返す。
async function fetchSlideInfo(slideId: string, authHeaders: Headers): Promise<SlideMetadataInput | undefined> {
    try {
        const res = await fetch(`${normalizeR2PublicUrl(env.R2_PUBLIC_URL)}slide-info-list.json`, {
            headers: authHeaders,
            // メタデータ取得用のリクエストは Cloudflare のキャッシュに任せて軽量化する。
            cf: { cacheTtl: 300, cacheEverything: true },
        } as RequestInit);
        if (!res.ok) {
            return undefined;
        }
        const list = (await res.json()) as SlideMetadataInput[];
        return list.find((item) => item.id === slideId);
    } catch {
        return undefined;
    }
}

// Slidev のデフォルト title / favicon / OGP を取り除き、スライド固有の SEO メタタグとタイトルガードを注入する。
function rewriteSlideHead(response: Response, slideId: string, slideInfo: SlideMetadataInput | undefined): Response {
    const meta = buildSlideSeoMetadata(slideId, slideInfo);
    const headTags = buildSlideHeadTags(meta);

    const rewriter = new HTMLRewriter()
        .on("html", {
            element(element) {
                element.setAttribute("lang", meta.lang);
            },
        })
        .on("title", {
            element(element) {
                element.remove();
            },
        })
        .on("link", {
            element(element) {
                if (shouldRemoveSlideHeadLink(element.getAttribute("rel"))) {
                    element.remove();
                }
            },
        })
        .on("meta", {
            element(element) {
                if (shouldRemoveSlideHeadMeta(element.getAttribute("name"), element.getAttribute("property"))) {
                    element.remove();
                }
            },
        })
        .on("head", {
            element(element) {
                element.append(headTags, { html: true });
            },
        });

    return rewriter.transform(response);
}

export const Route = createFileRoute("/(site)/_main/slide/$")({
    server: {
        handlers: {
            GET: async ({ params }) => {
                const splat = params._splat || "";
                const segments = splat.split("/").filter(Boolean);

                if (segments.length === 0) {
                    return new Response("Not found", { status: 404 });
                }

                const headers = new Headers();
                headers.append("CF-Access-Client-Id", env.CLOUDFLARE_ACCESS_CLIENT_ID);
                headers.append("CF-Access-Client-Secret", env.CLOUDFLARE_ACCESS_CLIENT_SECRET);

                const slideUrl = resolveSlideR2Url(env.R2_PUBLIC_URL, splat, segments);
                const res = await fetch(slideUrl, { headers });

                const contentType = res.headers.get("content-type") || "";

                // スライドのトップ HTML (`/slide/:id` または `/slide/:id/:pageNum`) には title / favicon / SEO メタを注入する。
                if (isSlideTopHtmlResponse(contentType, res.ok, segments)) {
                    const slideInfo = await fetchSlideInfo(segments[0], headers);
                    return rewriteSlideHead(res, segments[0], slideInfo);
                }

                if (!isStaticAsset(contentType)) {
                    return res;
                }

                // 静的アセットにはブラウザ・CDNキャッシュヘッダーを付与
                const responseHeaders = new Headers(res.headers);
                responseHeaders.set("Cache-Control", STATIC_CACHE_CONTROL);
                return new Response(res.body, {
                    status: res.status,
                    headers: responseHeaders,
                });
            },
        },
    },
    component: () => null,
});
