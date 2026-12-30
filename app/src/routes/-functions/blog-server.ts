import { createServerFn } from "@tanstack/react-start";
import { BLOG_CDN_BASE_URL, BLOG_INTEGRATION_ENABLED } from "@/config/blog-integration";
import {
    blogAssetImageUrl,
    blogDateSortKey,
    type BlogPostDetail,
    type BlogPostSummary,
    type BlogRelatedPost,
    type EmbeddingsPayload,
    extractBlogExcerpt,
    parseMdxFrontmatter,
    preprocessBlogMarkdown,
    resolveBlogDate,
    toBlogBibtex,
} from "./blog";
import { parseBibtexSummary } from "./blog-bibliography";

interface ManifestPost {
    uuid: string;
    slug: string;
    title: string;
    created?: string | null;
    updated?: string | null;
    option?: Record<string, unknown>;
}

interface RelatedIndexEntry {
    slug: string;
    title: string;
    imageId: string | null;
    related: { uuid: string; score: number }[];
}

type RelatedIndex = Record<string, RelatedIndexEntry>;

async function fetchJson<T>(url: string, fallback: T): Promise<T> {
    try {
        const res = await fetch(url, { signal: AbortSignal.timeout(2500) });
        if (!res.ok) return fallback;
        return (await res.json()) as T;
    } catch {
        return fallback;
    }
}

async function loadBlogPostsInternal(): Promise<BlogPostSummary[]> {
    if (!BLOG_INTEGRATION_ENABLED) return [];
    const [manifest, related] = await Promise.all([
        fetchJson<ManifestPost[]>(`${BLOG_CDN_BASE_URL}/article.json`, []),
        fetchJson<RelatedIndex>(`${BLOG_CDN_BASE_URL}/related.json`, {}),
    ]);
    return manifest
        .map((post) => {
            const imageId = related[post.uuid]?.imageId ?? null;
            return {
                uuid: post.uuid,
                slug: post.slug,
                title: post.title,
                created: resolveBlogDate(post),
                updated: post.updated ?? null,
                thumbnailUrl: imageId ? blogAssetImageUrl(post.uuid, imageId) : null,
            };
        })
        .sort((a, b) => blogDateSortKey(b.created).localeCompare(blogDateSortKey(a.created)));
}

async function loadBlogEmbeddingsInternal(): Promise<Record<string, string>> {
    if (!BLOG_INTEGRATION_ENABLED) return {};
    const payload = await fetchJson<EmbeddingsPayload | null>(`${BLOG_CDN_BASE_URL}/embeddings.json`, null);
    if (!payload || payload.encoding !== "int8-base64" || typeof payload.items !== "object" || !payload.items) {
        return {};
    }
    return payload.items;
}

export async function loadBlogPostInternal(slug: string): Promise<BlogPostDetail | null> {
    if (!BLOG_INTEGRATION_ENABLED) return null;
    const [slugIndex, relatedIndex] = await Promise.all([
        fetchJson<Record<string, string>>(`${BLOG_CDN_BASE_URL}/slug-index.json`, {}),
        fetchJson<RelatedIndex>(`${BLOG_CDN_BASE_URL}/related.json`, {}),
    ]);
    let uuid = slugIndex[slug] ?? null;
    let manifestMatch: ManifestPost | undefined;
    if (!uuid) {
        const manifest = await fetchJson<ManifestPost[]>(`${BLOG_CDN_BASE_URL}/article.json`, []);
        manifestMatch = manifest.find((p) => p.slug === slug);
        uuid = manifestMatch?.uuid ?? null;
    }
    if (!uuid) return null;

    const [mdxRes, info] = await Promise.all([
        fetch(`${BLOG_CDN_BASE_URL}/article/${encodeURIComponent(uuid)}/index.mdx`, {
            signal: AbortSignal.timeout(2500),
        }).catch(() => null),
        fetchJson<ManifestPost | null>(`${BLOG_CDN_BASE_URL}/article/${encodeURIComponent(uuid)}/info.json`, null),
    ]);
    if (!mdxRes || !mdxRes.ok) return null;

    const { frontmatter, body: rawBody } = parseMdxFrontmatter(await mdxRes.text());
    const { markdown: body, citedIds } = preprocessBlogMarkdown(rawBody, uuid, BLOG_CDN_BASE_URL);

    const references = await Promise.all(
        citedIds.map(async (id) => {
            const url = `${BLOG_CDN_BASE_URL}/article/${encodeURIComponent(uuid)}/reference/${encodeURIComponent(id)}.bib`;
            const bibtex = await fetch(url, { signal: AbortSignal.timeout(2000) })
                .then((res) => (res.ok ? res.text() : ""))
                .catch(() => "");
            return parseBibtexSummary(id, bibtex);
        }),
    );

    const title =
        (typeof frontmatter.title === "string" && frontmatter.title) || info?.title || manifestMatch?.title || slug;
    const description = typeof frontmatter.description === "string" ? frontmatter.description : "";
    const option =
        typeof frontmatter.option === "object" && frontmatter.option !== null
            ? (frontmatter.option as Record<string, unknown>)
            : info?.option;
    const created = resolveBlogDate({ created: info?.created ?? manifestMatch?.created ?? null, option });
    const updated = info?.updated ?? manifestMatch?.updated ?? null;
    const entry = relatedIndex[uuid];
    const thumbnailUrl = entry?.imageId ? blogAssetImageUrl(uuid, entry.imageId) : null;
    const related: BlogRelatedPost[] = (entry?.related ?? []).slice(0, 4).flatMap((rel) => {
        const target = relatedIndex[rel.uuid];
        if (!target) return [];
        return [{ uuid: rel.uuid, slug: target.slug, title: target.title }];
    });

    return {
        uuid,
        slug,
        title,
        description,
        excerpt: description || extractBlogExcerpt(rawBody),
        created,
        updated,
        rawBody,
        body,
        thumbnailUrl,
        references,
        related,
        bibtex: toBlogBibtex({ slug, title, created }),
    };
}

export const getBlogPosts = createServerFn({ method: "GET" }).handler(async () => loadBlogPostsInternal());

export const getBlogEmbeddings = createServerFn({ method: "GET" }).handler(async () => loadBlogEmbeddingsInternal());

export const getBlogPost = createServerFn({ method: "GET" })
    .validator((slug: string) => slug)
    .handler(async ({ data }) => loadBlogPostInternal(data));
