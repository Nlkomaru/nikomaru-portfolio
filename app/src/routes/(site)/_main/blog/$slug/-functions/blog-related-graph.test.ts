import { describe, expect, test } from "vitest";
import type { BlogPostSummary } from "@/routes/-functions/blog";
import type { Slide } from "../../talks/-types/slide";
import {
    buildBlogRelatedGraph,
    countCrossings,
    GRAPH_HEIGHT,
    layoutClearance,
    layoutTree,
    trimEdge,
    GRAPH_WIDTH,
    selectBlogRelatedItems,
} from "./blog-related-graph";

function encodeVector(values: number[]): string {
    let maxAbs = 0;
    for (const v of values) maxAbs = Math.max(maxAbs, Math.abs(v));
    const scale = maxAbs > 0 ? 127 / maxAbs : 1;
    const bytes = new Uint8Array(values.length);
    for (let i = 0; i < values.length; i++) {
        const q = Math.max(-127, Math.min(127, Math.round(values[i]! * scale)));
        bytes[i] = q < 0 ? q + 256 : q;
    }
    let bin = "";
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin);
}

function basisVector(angle: number, dim = 64): string {
    return encodeVector(Array.from({ length: dim }, (_, i) => Math.cos(angle + i * 0.37)));
}

function makeSlide(i: number): Slide {
    return {
        id: `slide-${i}`,
        title: `Slide ${i}`,
        thumbnailImage: `/slide/slide-${i}/picture/1.avif`,
        thumbnailBlurhash: undefined,
        pageCount: 10,
        slideUrl: `/slide/slide-${i}`,
        presentationUrl: undefined,
        lastUpdate: "2026-01-01T00:00:00Z",
        presentationDate: "2026-01-01",
        presentationName: "Conf",
        tags: [],
        type: "public",
    };
}

function makeBlog(i: number): BlogPostSummary {
    return {
        uuid: `blog-${i}`,
        slug: `slug-${i}`,
        title: `Blog ${i}`,
        created: "2026-02-01",
        updated: null,
        thumbnailUrl: `https://cdn.example/blog-${i}.avif`,
    };
}

describe("selectBlogRelatedItems", () => {
    const config = { limit: 5, minBlogCount: 3, maxSlideCount: 3 };

    test("guarantees minBlogCount=3 even when slides score higher", () => {
        const slides = Array.from({ length: 10 }, (_, i) => makeSlide(i));
        const blogPosts = Array.from({ length: 6 }, (_, i) => makeBlog(i));
        const slideEmbeddings = Object.fromEntries(slides.map((s, i) => [s.id, basisVector(0.01 * (i + 1))]));
        const blogEmbeddings = {
            "blog-0": basisVector(0),
            "blog-1": basisVector(0.4),
            "blog-2": basisVector(0.5),
            "blog-3": basisVector(0.6),
            "blog-4": basisVector(0.7),
            "blog-5": basisVector(0.8),
        };

        const picked = selectBlogRelatedItems({
            targetKey: "blog:blog-0",
            slides,
            blogPosts,
            slideEmbeddings,
            blogEmbeddings,
            config,
        });

        expect(picked).toHaveLength(5);
        expect(picked.filter((item) => item.kind === "blog").length).toBeGreaterThanOrEqual(3);
        expect(picked.filter((item) => item.kind === "slide").length).toBeLessThanOrEqual(3);
    });

    test("picks 2 blogs + 3 slides when only 2 other blogs exist", () => {
        const slides = Array.from({ length: 10 }, (_, i) => makeSlide(i));
        const blogPosts = Array.from({ length: 3 }, (_, i) => makeBlog(i));
        const slideEmbeddings = Object.fromEntries(slides.map((s, i) => [s.id, basisVector(0.02 * (i + 1))]));
        const blogEmbeddings = Object.fromEntries(blogPosts.map((b, i) => [b.uuid, basisVector(i * 0.3)]));

        const picked = selectBlogRelatedItems({
            targetKey: "blog:blog-0",
            slides,
            blogPosts,
            slideEmbeddings,
            blogEmbeddings,
            config,
        });

        expect(picked).toHaveLength(5);
        expect(picked.filter((item) => item.kind === "blog")).toHaveLength(2);
        expect(picked.filter((item) => item.kind === "slide")).toHaveLength(3);
    });

    test("caps slides at maxSlideCount=3 when only 1 other blog exists", () => {
        const slides = Array.from({ length: 10 }, (_, i) => makeSlide(i));
        const blogPosts = Array.from({ length: 2 }, (_, i) => makeBlog(i));
        const slideEmbeddings = Object.fromEntries(slides.map((s, i) => [s.id, basisVector(0.02 * (i + 1))]));
        const blogEmbeddings = Object.fromEntries(blogPosts.map((b, i) => [b.uuid, basisVector(i * 0.3)]));

        const picked = selectBlogRelatedItems({
            targetKey: "blog:blog-0",
            slides,
            blogPosts,
            slideEmbeddings,
            blogEmbeddings,
            config,
        });

        expect(picked).toHaveLength(4);
        expect(picked.filter((item) => item.kind === "blog")).toHaveLength(1);
        expect(picked.filter((item) => item.kind === "slide")).toHaveLength(3);
    });

    test("falls back to blog related list with thumbnails when embeddings are empty", () => {
        const picked = selectBlogRelatedItems({
            targetKey: "blog:blog-0",
            slides: [makeSlide(0)],
            blogPosts: [makeBlog(0), makeBlog(1)],
            slideEmbeddings: {},
            blogEmbeddings: {},
            fallbackRelated: [{ uuid: "blog-1", slug: "slug-1", title: "Blog 1" }],
            config,
        });

        expect(picked).toEqual([
            {
                kind: "blog",
                key: "blog:blog-1",
                idOrSlug: "slug-1",
                title: "Blog 1",
                thumbnailUrl: "https://cdn.example/blog-1.avif",
                score: 0,
            },
        ]);
    });
});

test("trimEdge runs from rim to rim and never reverses", () => {
    expect(trimEdge({ x: 0, y: 0 }, { x: 50, y: 0 }, 20, 16)).toEqual([
        { x: 20, y: 0 },
        { x: 34, y: 0 },
    ]);
    const [start, end] = trimEdge({ x: 0, y: 0 }, { x: 30, y: 0 }, 20, 16);
    expect(end).toEqual(start);
});

test("keeps every possible tree roomy, uncrossed, and inside the graph area", () => {
    const check = (edges: [number, number][]) => {
        const { points } = layoutTree(edges.length + 1, edges);
        const shape = JSON.stringify(edges);
        expect(countCrossings(points, edges), shape).toBe(0);
        // ノードの直径 28px と両端の隙間を除いても、線が十分に見える長さ。
        expect(layoutClearance(points, edges), shape).toBeGreaterThan(50);
        for (const { x, y } of points) {
            expect(x >= 0 && x <= GRAPH_WIDTH && y >= 0 && y <= GRAPH_HEIGHT, shape).toBe(true);
        }
    };
    const grow = (edges: [number, number][]) => {
        if (edges.length > 0) check(edges);
        if (edges.length === 5) return;
        for (let parent = 0; parent <= edges.length; parent++) {
            grow([...edges, [parent, edges.length + 1]]);
        }
    };
    grow([]);
});

describe("buildBlogRelatedGraph", () => {
    test("fits the graph area with thumbnails, zero crossings, and mixed node kinds", () => {
        const slides = Array.from({ length: 4 }, (_, i) => makeSlide(i));
        const blogPosts = Array.from({ length: 5 }, (_, i) => makeBlog(i));
        const slideEmbeddings = Object.fromEntries(slides.map((s, i) => [s.id, basisVector(0.03 * (i + 1))]));
        const blogEmbeddings = Object.fromEntries(blogPosts.map((b, i) => [b.uuid, basisVector(i * 0.25)]));

        const graph = buildBlogRelatedGraph({
            currentPost: {
                uuid: "blog-0",
                slug: "slug-0",
                title: "Blog 0",
                thumbnailUrl: "https://cdn.example/blog-0.avif",
                related: [],
            },
            slides,
            blogPosts,
            slideEmbeddings,
            blogEmbeddings,
        });

        expect(graph.width).toBe(GRAPH_WIDTH);
        expect(graph.height).toBeLessThanOrEqual(GRAPH_HEIGHT);
        expect(graph.nodes[0]?.isCurrent).toBe(true);
        expect(graph.nodes[0]?.thumbnailUrl).toBe("https://cdn.example/blog-0.avif");
        expect(graph.nodes).toHaveLength(6);
        expect(graph.edges).toHaveLength(5);
        expect(countCrossings(graph.nodes, graph.edges)).toBe(0);
        expect(graph.nodes.some((n) => n.kind === "slide" && n.thumbnailUrl?.startsWith("/slide/"))).toBe(true);
        expect(
            graph.nodes.some((n) => n.kind === "blog" && !n.isCurrent && n.thumbnailUrl?.startsWith("https://")),
        ).toBe(true);
    });
});
