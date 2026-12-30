import { describe, expect, test } from "vitest";
import type { BlogPostSummary } from "@/routes/-functions/blog";
import type { Slide } from "../-types/slide";
import {
    buildUnifiedTalksGraph,
    countCrossings,
    findUnifiedRelatedItems,
    selectUnifiedGraphItems,
} from "./talks-graph";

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

function makeSlide(i: number): Slide {
    return {
        id: `slide-${i}`,
        title: `Slide ${i}`,
        thumbnailImage: undefined,
        thumbnailBlurhash: undefined,
        pageCount: 10,
        slideUrl: `/slide/slide-${i}`,
        presentationUrl: undefined,
        lastUpdate: `2026-01-${String((i % 28) + 1).padStart(2, "0")}T00:00:00Z`,
        presentationDate: `2026-01-${String((i % 28) + 1).padStart(2, "0")}`,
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
        created: `2026-02-${String((i % 28) + 1).padStart(2, "0")}`,
        updated: null,
        thumbnailUrl: null,
    };
}

function basisVector(angle: number, dim = 64): string {
    return encodeVector(Array.from({ length: dim }, (_, i) => Math.cos(angle + i * 0.37)));
}

describe("selectUnifiedGraphItems", () => {
    const config = { maxTotalNodes: 18, minBlogCount: 6, maxSlideCount: 10 };

    test("15 slides + 6 blogs -> 10 slides + 6 blogs", () => {
        const picked = selectUnifiedGraphItems(
            Array.from({ length: 15 }, (_, i) => makeSlide(i)),
            Array.from({ length: 6 }, (_, i) => makeBlog(i)),
            config,
        );
        expect(picked.slides).toHaveLength(10);
        expect(picked.blogPosts).toHaveLength(6);
    });

    test("25 slides + 12 blogs -> 10 slides + 8 blogs", () => {
        const picked = selectUnifiedGraphItems(
            Array.from({ length: 25 }, (_, i) => makeSlide(i)),
            Array.from({ length: 12 }, (_, i) => makeBlog(i)),
            config,
        );
        expect(picked.slides).toHaveLength(10);
        expect(picked.blogPosts).toHaveLength(8);
    });

    test("4 slides + 12 blogs -> 4 slides + 12 blogs", () => {
        const picked = selectUnifiedGraphItems(
            Array.from({ length: 4 }, (_, i) => makeSlide(i)),
            Array.from({ length: 12 }, (_, i) => makeBlog(i)),
            config,
        );
        expect(picked.slides).toHaveLength(4);
        expect(picked.blogPosts).toHaveLength(12);
    });

    test("15 slides + 0 blogs -> 10 slides + 0 blogs", () => {
        const picked = selectUnifiedGraphItems(
            Array.from({ length: 15 }, (_, i) => makeSlide(i)),
            [],
            config,
        );
        expect(picked.slides).toHaveLength(10);
        expect(picked.blogPosts).toHaveLength(0);
    });
});

describe("buildUnifiedTalksGraph", () => {
    test("connects similar slide and blog nodes with zero edge crossings", () => {
        const slides = Array.from({ length: 10 }, (_, i) => makeSlide(i));
        const blogPosts = Array.from({ length: 8 }, (_, i) => makeBlog(i));
        const slideEmbeddings = Object.fromEntries(slides.map((s, i) => [s.id, basisVector(i * 0.45)]));
        const blogEmbeddings = Object.fromEntries(blogPosts.map((b, i) => [b.uuid, basisVector(i * 0.45 + 0.03)]));

        const graph = buildUnifiedTalksGraph({
            slides,
            blogPosts,
            slideEmbeddings,
            blogEmbeddings,
        });

        expect(graph.nodes).toHaveLength(18);
        expect(graph.nodes.filter((n) => n.kind === "slide")).toHaveLength(10);
        expect(graph.nodes.filter((n) => n.kind === "blog")).toHaveLength(8);
        expect(countCrossings(graph.nodes, graph.edges)).toBe(0);

        const hasCrossDomainEdge = graph.edges.some((edge) => {
            const a = graph.nodes[edge.from];
            const b = graph.nodes[edge.to];
            return a && b && a.kind !== b.kind;
        });
        expect(hasCrossDomainEdge).toBe(true);
    });

    test("findUnifiedRelatedItems returns mixed slides and blog posts ordered by cosine score", () => {
        const slides = [makeSlide(0), makeSlide(1)];
        const blogPosts = [makeBlog(0), makeBlog(1)];
        const slideEmbeddings = {
            "slide-0": basisVector(0.02),
            "slide-1": basisVector(2.8),
        };
        const blogEmbeddings = {
            "blog-0": basisVector(0),
            "blog-1": basisVector(0.25),
        };

        const related = findUnifiedRelatedItems({
            targetKey: "blog:blog-0",
            slides,
            blogPosts,
            slideEmbeddings,
            blogEmbeddings,
            limit: 3,
        });

        expect(related).toHaveLength(3);
        expect(related[0]?.key).toBe("slide:slide-0");
        expect(related[1]?.key).toBe("blog:blog-1");
    });
});
