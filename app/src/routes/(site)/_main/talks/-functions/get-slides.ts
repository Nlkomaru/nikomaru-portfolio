import { env } from "cloudflare:workers";
import { createServerFn } from "@tanstack/react-start";
import { normalizeR2PublicUrl } from "../../slide/-functions/slide-route-helper";
import { type SlideInfoV2, toSlides } from "./slide-info";

interface SlideEmbeddingsPayload {
    encoding?: string;
    items?: Record<string, string>;
}

function r2AccessHeaders(): Headers {
    const headers = new Headers();
    headers.append("CF-Access-Client-Id", env.CLOUDFLARE_ACCESS_CLIENT_ID);
    headers.append("CF-Access-Client-Secret", env.CLOUDFLARE_ACCESS_CLIENT_SECRET);
    return headers;
}

// R2からスライド一覧のメタデータのみを取得（画像はプロキシURL経由でブラウザが直接読み込む）
export const getSlides = createServerFn({ method: "GET" }).handler(async () => {
    const res = await fetch(`${normalizeR2PublicUrl(env.R2_PUBLIC_URL)}slide-info-list.json`, {
        headers: r2AccessHeaders(),
    });

    const data = (await res.json()) as SlideInfoV2[];

    return toSlides(data);
});

export const getSlideEmbeddings = createServerFn({ method: "GET" }).handler(async () => {
    try {
        const res = await fetch(`${normalizeR2PublicUrl(env.R2_PUBLIC_URL)}slide-embeddings.json`, {
            headers: r2AccessHeaders(),
            signal: AbortSignal.timeout(2500),
        });
        if (!res.ok) return {};
        const payload = (await res.json()) as SlideEmbeddingsPayload;
        if (payload.encoding !== "int8-base64" || !payload.items || typeof payload.items !== "object") {
            return {};
        }
        return payload.items;
    } catch {
        return {};
    }
});
