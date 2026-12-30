import { TALKS_GRAPH_CONFIG } from "@/config/blog-integration";
import { blogDateSortKey, type BlogPostSummary } from "@/routes/-functions/blog";
import type { Slide } from "../-types/slide";

export interface Point {
    x: number;
    y: number;
}

export interface TalksGraphConfig {
    maxTotalNodes: number;
    minBlogCount: number;
    maxSlideCount: number;
}

export type TalksGraphItemKind = "slide" | "blog";

export interface TalksGraphNode {
    kind: TalksGraphItemKind;
    key: string;
    idOrSlug: string;
    title: string;
    date: string | null;
    x: number;
    y: number;
}

export interface TalksGraphEdge {
    from: number;
    to: number;
    weight: number;
}

export interface UnifiedTalksGraph {
    nodes: TalksGraphNode[];
    edges: TalksGraphEdge[];
    width: number;
    height: number;
}

export interface UnifiedRelatedItem {
    kind: TalksGraphItemKind;
    key: string;
    idOrSlug: string;
    title: string;
    score: number;
}

export const GRAPH_WIDTH = 960;
export const GRAPH_HEIGHT = 220;
const PADDING_X = 56;
const PADDING_Y = 38;
const EPS = 1e-6;
const MIN_CANDIDATE_SCORE = 0.25;
const MIN_EXTRA_EDGE_SCORE = 0.35;
const MAX_NODE_DEGREE = 4;
const MAX_EXTRA_EDGES_CAP = 4;
const MIN_EDGE_NODE_CLEARANCE = 22;
const NEIGHBORS_PER_NODE = 5;

function cross(o: Point, a: Point, b: Point): number {
    return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
}

function onSegment(p: Point, a: Point, b: Point): boolean {
    return (
        p.x >= Math.min(a.x, b.x) - EPS &&
        p.x <= Math.max(a.x, b.x) + EPS &&
        p.y >= Math.min(a.y, b.y) - EPS &&
        p.y <= Math.max(a.y, b.y) + EPS
    );
}

export function segmentsIntersect(a: Point, b: Point, c: Point, d: Point): boolean {
    const d1 = cross(a, b, c);
    const d2 = cross(a, b, d);
    const d3 = cross(c, d, a);
    const d4 = cross(c, d, b);

    if (((d1 > EPS && d2 < -EPS) || (d1 < -EPS && d2 > EPS)) && ((d3 > EPS && d4 < -EPS) || (d3 < -EPS && d4 > EPS))) {
        return true;
    }
    if (Math.abs(d1) <= EPS && onSegment(c, a, b)) return true;
    if (Math.abs(d2) <= EPS && onSegment(d, a, b)) return true;
    if (Math.abs(d3) <= EPS && onSegment(a, c, d)) return true;
    if (Math.abs(d4) <= EPS && onSegment(b, c, d)) return true;
    return false;
}

export function countCrossings(
    points: readonly Point[],
    edges: readonly Pick<TalksGraphEdge, "from" | "to">[],
): number {
    let crossings = 0;
    for (let i = 0; i < edges.length; i++) {
        const e1 = edges[i];
        if (!e1) continue;
        const pa = points[e1.from];
        const pb = points[e1.to];
        if (!pa || !pb) continue;
        for (let j = i + 1; j < edges.length; j++) {
            const e2 = edges[j];
            if (!e2) continue;
            if (e1.from === e2.from || e1.from === e2.to || e1.to === e2.from || e1.to === e2.to) continue;
            const pc = points[e2.from];
            const pd = points[e2.to];
            if (!pc || !pd) continue;
            if (segmentsIntersect(pa, pb, pc, pd)) crossings++;
        }
    }
    return crossings;
}

function pointToSegmentDistance(p: Point, a: Point, b: Point): number {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lenSq = dx * dx + dy * dy;
    if (lenSq <= EPS) return Math.hypot(p.x - a.x, p.y - a.y);
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

function planarTreeInitialPoints(
    count: number,
    edges: readonly [number, number][],
    spreadX: number,
    spreadY: number,
): Point[] {
    const adj: number[][] = Array.from({ length: count }, () => []);
    for (const [a, b] of edges) {
        adj[a]?.push(b);
        adj[b]?.push(a);
    }

    const parent = Array.from({ length: count }, () => -1);
    const children: number[][] = Array.from({ length: count }, () => []);
    const order: number[] = [];
    const visited = Array.from({ length: count }, () => false);

    for (let root = 0; root < count; root++) {
        if (visited[root]) continue;
        visited[root] = true;
        const queue = [root];
        while (queue.length > 0) {
            const u = queue.shift();
            if (u === undefined) break;
            order.push(u);
            for (const v of adj[u] ?? []) {
                if (visited[v]) continue;
                visited[v] = true;
                parent[v] = u;
                children[u]?.push(v);
                queue.push(v);
            }
        }
    }

    const weight = Array.from({ length: count }, () => 1);
    for (let i = order.length - 1; i >= 0; i--) {
        const u = order[i];
        if (u === undefined) continue;
        const p = parent[u];
        if (p !== undefined && p >= 0) {
            weight[p] = (weight[p] ?? 1) + (weight[u] ?? 1);
        }
    }

    const points: Point[] = Array.from({ length: count }, () => ({ x: 0, y: 0 }));
    const place = (u: number, angleStart: number, angleEnd: number, radius: number) => {
        const kids = children[u] ?? [];
        const origin = points[u];
        if (!origin || kids.length === 0) return;
        const total = kids.reduce((sum, v) => sum + (weight[v] ?? 1), 0);
        let cursor = angleStart;
        for (const v of kids) {
            const share = ((angleEnd - angleStart) * (weight[v] ?? 1)) / Math.max(total, 1);
            const mid = cursor + share / 2;
            const target = points[v];
            if (target) {
                target.x = origin.x + Math.cos(mid) * radius * spreadX;
                target.y = origin.y + Math.sin(mid) * radius * spreadY;
            }
            place(v, cursor, cursor + share, radius * 0.92);
            cursor += share;
        }
    };

    const roots = order.filter((u) => (parent[u] ?? -1) < 0);
    roots.forEach((root, idx) => {
        const p = points[root];
        if (p && roots.length > 1) {
            p.x = (idx - (roots.length - 1) / 2) * spreadX * 2.2;
        }
        place(root, 0, Math.PI * 2, 1);
    });

    return points;
}

function createsCrossing(
    node: number,
    candidate: Point,
    points: readonly Point[],
    edges: readonly [number, number][],
): boolean {
    for (let i = 0; i < edges.length; i++) {
        const e1 = edges[i];
        if (!e1) continue;
        const [a, b] = e1;
        if (a !== node && b !== node) continue;
        const pa = a === node ? candidate : points[a];
        const pb = b === node ? candidate : points[b];
        if (!pa || !pb) continue;
        for (let j = 0; j < edges.length; j++) {
            if (i === j) continue;
            const e2 = edges[j];
            if (!e2) continue;
            const [c, d] = e2;
            if (a === c || a === d || b === c || b === d) continue;
            const pc = points[c];
            const pd = points[d];
            if (!pc || !pd) continue;
            if (segmentsIntersect(pa, pb, pc, pd)) return true;
        }
    }
    return false;
}

function relaxPlanar(
    initialPoints: readonly Point[],
    edges: readonly [number, number][],
    springLength: (edgeIndex: number) => number,
): Point[] {
    const count = initialPoints.length;
    const points = initialPoints.map((p) => ({ x: p.x, y: p.y }));
    const steps = 260;
    const repulsion = 14000;
    const maxRepulsion = 14;
    const gravityX = 0.006;
    const gravityY = 0.05;
    const springStrength = 0.08;

    for (let step = 0; step < steps; step++) {
        const cooling = 1 - step / steps;
        for (let i = 0; i < count; i++) {
            const p = points[i];
            if (!p) continue;
            let fx = -p.x * gravityX;
            let fy = -p.y * gravityY;

            for (let j = 0; j < count; j++) {
                if (i === j) continue;
                const q = points[j];
                if (!q) continue;
                const dx = p.x - q.x;
                const dy = p.y - q.y;
                const distance = Math.max(Math.hypot(dx, dy), 1);
                const f = Math.min(repulsion / distance ** 2, maxRepulsion) / distance;
                fx += dx * f;
                fy += dy * f;
            }

            for (let eIdx = 0; eIdx < edges.length; eIdx++) {
                const edge = edges[eIdx];
                if (!edge) continue;
                const [a, b] = edge;
                if (a !== i && b !== i) continue;
                const other = a === i ? b : a;
                const q = points[other];
                if (!q) continue;
                const dx = p.x - q.x;
                const dy = p.y - q.y;
                const distance = Math.max(Math.hypot(dx, dy), 1);
                const ideal = springLength(eIdx);
                const f = ((ideal - distance) * springStrength) / distance;
                fx += dx * f;
                fy += dy * f;
            }

            const full: Point = { x: p.x + fx * cooling, y: p.y + fy * cooling };
            if (!createsCrossing(i, full, points, edges)) {
                p.x = full.x;
                p.y = full.y;
                continue;
            }
            const half: Point = { x: p.x + fx * cooling * 0.5, y: p.y + fy * cooling * 0.5 };
            if (!createsCrossing(i, half, points, edges)) {
                p.x = half.x;
                p.y = half.y;
            }
        }
    }

    return points;
}

class UnionFind {
    private readonly parent: number[];

    constructor(size: number) {
        this.parent = Array.from({ length: size }, (_, i) => i);
    }

    find(x: number): number {
        let root = x;
        while (true) {
            const parent = this.parent[root];
            if (parent === undefined || parent === root) break;
            root = parent;
        }
        let current = x;
        while (current !== root) {
            const next = this.parent[current];
            if (next === undefined) break;
            this.parent[current] = root;
            current = next;
        }
        return root;
    }

    union(a: number, b: number): boolean {
        const rootA = this.find(a);
        const rootB = this.find(b);
        if (rootA === rootB) return false;
        this.parent[rootB] = rootA;
        return true;
    }
}

export function decodeInt8Base64(b64: string): Int8Array | null {
    try {
        const binary = atob(b64);
        const out = new Int8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
            const byte = binary.charCodeAt(i);
            out[i] = byte > 127 ? byte - 256 : byte;
        }
        return out;
    } catch {
        return null;
    }
}

export function cosineInt8(a: Int8Array, b: Int8Array): number {
    if (a.length === 0 || a.length !== b.length) return 0;
    let dot = 0;
    let na = 0;
    let nb = 0;
    for (let i = 0; i < a.length; i++) {
        const av = a[i] ?? 0;
        const bv = b[i] ?? 0;
        dot += av * bv;
        na += av * av;
        nb += bv * bv;
    }
    const denom = Math.sqrt(na * nb);
    return denom > 0 ? dot / denom : 0;
}

/**
 * Selects slides and blog posts while honoring minimum blog count and maximum slide count
 * within the graph's total node budget.
 */
export function selectUnifiedGraphItems(
    slides: readonly Slide[],
    blogPosts: readonly BlogPostSummary[],
    config: TalksGraphConfig = TALKS_GRAPH_CONFIG,
): { slides: Slide[]; blogPosts: BlogPostSummary[] } {
    const sortedSlides = [...slides].sort((a, b) =>
        blogDateSortKey(b.presentationDate ?? b.lastUpdate ?? null).localeCompare(
            blogDateSortKey(a.presentationDate ?? a.lastUpdate ?? null),
        ),
    );
    const sortedBlogs = [...blogPosts].sort((a, b) =>
        blogDateSortKey(b.created).localeCompare(blogDateSortKey(a.created)),
    );

    const reservedBlogs = Math.min(sortedBlogs.length, config.minBlogCount);
    const slideLimit = Math.min(
        sortedSlides.length,
        config.maxSlideCount,
        Math.max(0, config.maxTotalNodes - reservedBlogs),
    );
    const blogLimit = Math.min(sortedBlogs.length, Math.max(reservedBlogs, config.maxTotalNodes - slideLimit));

    return {
        slides: sortedSlides.slice(0, slideLimit),
        blogPosts: sortedBlogs.slice(0, blogLimit),
    };
}

function fitToCanvas(points: readonly Point[]): Point[] {
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);

    const availX = GRAPH_WIDTH - PADDING_X * 2;
    const availY = GRAPH_HEIGHT - PADDING_Y * 2;
    const spanX = Math.max(maxX - minX, 1);
    const spanY = Math.max(maxY - minY, 1);
    const scaleX = Math.min(1.25, availX / spanX);
    const scaleY = Math.min(1.15, availY / spanY);
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;

    return points.map((p) => ({
        x: Math.round(
            Math.min(GRAPH_WIDTH - PADDING_X, Math.max(PADDING_X, GRAPH_WIDTH / 2 + (p.x - centerX) * scaleX)),
        ),
        y: Math.round(
            Math.min(GRAPH_HEIGHT - PADDING_Y, Math.max(PADDING_Y, GRAPH_HEIGHT / 2 + (p.y - centerY) * scaleY)),
        ),
    }));
}

function addPlanarCrossEdges(
    points: readonly Point[],
    backboneEdges: readonly TalksGraphEdge[],
    candidates: readonly TalksGraphEdge[],
    count: number,
): TalksGraphEdge[] {
    const edges = [...backboneEdges];
    const degree = Array.from({ length: count }, () => 0);
    const chosenKeys = new Set<string>();
    for (const edge of edges) {
        chosenKeys.add(`${edge.from}-${edge.to}`);
        degree[edge.from] = (degree[edge.from] ?? 0) + 1;
        degree[edge.to] = (degree[edge.to] ?? 0) + 1;
    }

    const maxExtra = Math.min(Math.floor(count / 2), MAX_EXTRA_EDGES_CAP);
    let extraAdded = 0;
    for (const edge of candidates) {
        if (extraAdded >= maxExtra) break;
        if (edge.weight < MIN_EXTRA_EDGE_SCORE) break;
        const key = `${edge.from}-${edge.to}`;
        if (chosenKeys.has(key)) continue;
        if ((degree[edge.from] ?? 0) >= MAX_NODE_DEGREE || (degree[edge.to] ?? 0) >= MAX_NODE_DEGREE) continue;
        const pFrom = points[edge.from];
        const pTo = points[edge.to];
        if (!pFrom || !pTo) continue;

        const intersects = edges.some((other) => {
            if (other.from === edge.from || other.from === edge.to || other.to === edge.from || other.to === edge.to) {
                return false;
            }
            const oa = points[other.from];
            const ob = points[other.to];
            return oa && ob ? segmentsIntersect(pFrom, pTo, oa, ob) : false;
        });
        if (intersects) continue;

        const tooClose = points.some((pt, idx) => {
            if (idx === edge.from || idx === edge.to) return false;
            return pointToSegmentDistance(pt, pFrom, pTo) < MIN_EDGE_NODE_CLEARANCE;
        });
        if (tooClose) continue;

        chosenKeys.add(key);
        edges.push(edge);
        degree[edge.from] = (degree[edge.from] ?? 0) + 1;
        degree[edge.to] = (degree[edge.to] ?? 0) + 1;
        extraAdded++;
    }

    return edges;
}

/** Builds a crossing-free semantic graph uniting public slides (squares) and blog posts (circles). */
export function buildUnifiedTalksGraph(input: {
    slides: readonly Slide[];
    blogPosts: readonly BlogPostSummary[];
    slideEmbeddings: Record<string, string>;
    blogEmbeddings: Record<string, string>;
    config?: TalksGraphConfig;
}): UnifiedTalksGraph {
    const selected = selectUnifiedGraphItems(input.slides, input.blogPosts, input.config);
    const items: Array<{
        kind: TalksGraphItemKind;
        key: string;
        idOrSlug: string;
        title: string;
        date: string | null;
        sortDate: string;
        vector: Int8Array | null;
    }> = [
        ...selected.slides.map((slide) => {
            const raw = slide.presentationDate ?? slide.lastUpdate ?? null;
            const b64 = input.slideEmbeddings[slide.id];
            return {
                kind: "slide" as const,
                key: `slide:${slide.id}`,
                idOrSlug: slide.id,
                title: slide.title,
                date: raw,
                sortDate: blogDateSortKey(raw),
                vector: b64 ? decodeInt8Base64(b64) : null,
            };
        }),
        ...selected.blogPosts.map((post) => {
            const b64 = input.blogEmbeddings[post.uuid];
            return {
                kind: "blog" as const,
                key: `blog:${post.uuid}`,
                idOrSlug: post.slug,
                title: post.title || post.slug,
                date: post.created,
                sortDate: blogDateSortKey(post.created),
                vector: b64 ? decodeInt8Base64(b64) : null,
            };
        }),
    ].sort((a, b) => b.sortDate.localeCompare(a.sortDate));

    if (items.length === 0) {
        return { nodes: [], edges: [], width: GRAPH_WIDTH, height: GRAPH_HEIGHT };
    }
    if (items.length === 1) {
        const only = items[0]!;
        return {
            nodes: [
                {
                    kind: only.kind,
                    key: only.key,
                    idOrSlug: only.idOrSlug,
                    title: only.title,
                    date: only.date,
                    x: Math.round(GRAPH_WIDTH / 2),
                    y: Math.round(GRAPH_HEIGHT / 2),
                },
            ],
            edges: [],
            width: GRAPH_WIDTH,
            height: GRAPH_HEIGHT,
        };
    }

    const candidateMap = new Map<string, TalksGraphEdge>();
    for (let i = 0; i < items.length; i++) {
        const vecA = items[i]?.vector;
        if (!vecA) continue;
        const scores: Array<{ j: number; score: number }> = [];
        for (let j = 0; j < items.length; j++) {
            if (i === j) continue;
            const vecB = items[j]?.vector;
            if (!vecB) continue;
            const score = cosineInt8(vecA, vecB);
            if (score >= MIN_CANDIDATE_SCORE) {
                scores.push({ j, score });
            }
        }
        scores.sort((a, b) => b.score - a.score);
        for (const neighbor of scores.slice(0, NEIGHBORS_PER_NODE)) {
            const from = Math.min(i, neighbor.j);
            const to = Math.max(i, neighbor.j);
            const key = `${from}-${to}`;
            const existing = candidateMap.get(key);
            if (!existing || neighbor.score > existing.weight) {
                candidateMap.set(key, { from, to, weight: Number(neighbor.score.toFixed(4)) });
            }
        }
    }

    const candidates = [...candidateMap.values()].sort((a, b) => b.weight - a.weight || a.from - b.from || a.to - b.to);
    const uf = new UnionFind(items.length);
    const backboneEdges: TalksGraphEdge[] = [];

    for (const edge of candidates) {
        if (uf.union(edge.from, edge.to)) {
            backboneEdges.push(edge);
        }
    }
    for (let i = 0; i < items.length; i++) {
        const neighbor = i > 0 ? i - 1 : i + 1;
        if (uf.union(i, neighbor)) {
            backboneEdges.push({
                from: Math.min(i, neighbor),
                to: Math.max(i, neighbor),
                weight: 0.15,
            });
        }
    }

    const pairs: [number, number][] = backboneEdges.map((e) => [e.from, e.to]);
    const initial = planarTreeInitialPoints(items.length, pairs, 130, 56);
    const relaxed = relaxPlanar(initial, pairs, (idx) => 125 - (backboneEdges[idx]?.weight ?? 0.3) * 45);
    const points = fitToCanvas(relaxed);
    const edges = addPlanarCrossEdges(points, backboneEdges, candidates, items.length);

    return {
        nodes: items.map((item, i) => ({
            kind: item.kind,
            key: item.key,
            idOrSlug: item.idOrSlug,
            title: item.title,
            date: item.date,
            x: points[i]?.x ?? Math.round(GRAPH_WIDTH / 2),
            y: points[i]?.y ?? Math.round(GRAPH_HEIGHT / 2),
        })),
        edges,
        width: GRAPH_WIDTH,
        height: GRAPH_HEIGHT,
    };
}

/** Finds top related slides and blog posts for a given target key using shared int8 embeddings. */
export function findUnifiedRelatedItems(input: {
    targetKey: string;
    slides: readonly Slide[];
    blogPosts: readonly BlogPostSummary[];
    slideEmbeddings: Record<string, string>;
    blogEmbeddings: Record<string, string>;
    limit?: number;
}): UnifiedRelatedItem[] {
    const limit = input.limit ?? 5;
    const all = [
        ...input.slides.map((slide) => {
            const b64 = input.slideEmbeddings[slide.id];
            return {
                kind: "slide" as const,
                key: `slide:${slide.id}`,
                idOrSlug: slide.id,
                title: slide.title,
                vector: b64 ? decodeInt8Base64(b64) : null,
            };
        }),
        ...input.blogPosts.map((post) => {
            const b64 = input.blogEmbeddings[post.uuid];
            return {
                kind: "blog" as const,
                key: `blog:${post.uuid}`,
                idOrSlug: post.slug,
                title: post.title || post.slug,
                vector: b64 ? decodeInt8Base64(b64) : null,
            };
        }),
    ];

    const target = all.find((item) => item.key === input.targetKey);
    if (!target?.vector) return [];

    return all
        .filter((item) => item.key !== input.targetKey && item.vector !== null)
        .map((item) => ({
            kind: item.kind,
            key: item.key,
            idOrSlug: item.idOrSlug,
            title: item.title,
            score: Number(cosineInt8(target.vector!, item.vector!).toFixed(4)),
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, limit);
}
