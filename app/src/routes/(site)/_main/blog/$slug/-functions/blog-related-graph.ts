import { BLOG_RELATED_GRAPH_CONFIG } from "@/config/blog-integration";
import type { BlogPostSummary, BlogRelatedPost } from "@/routes/-functions/blog";
import type { Slide } from "../../talks/-types/slide";

export interface Point {
    x: number;
    y: number;
}

export interface BlogRelatedGraphConfig {
    limit: number;
    minBlogCount: number;
    maxSlideCount: number;
}

export type RelatedItemKind = "slide" | "blog";

export interface BlogRelatedCandidate {
    kind: RelatedItemKind;
    key: string;
    idOrSlug: string;
    title: string;
    thumbnailUrl: string | null;
    score: number;
}

export interface BlogRelatedGraphNode extends BlogRelatedCandidate {
    isCurrent: boolean;
    x: number;
    y: number;
}

export interface BlogRelatedGraph {
    nodes: BlogRelatedGraphNode[];
    edges: [number, number][];
    width: number;
    height: number;
}

export const GRAPH_WIDTH = 272;
export const GRAPH_HEIGHT = 150;
const PADDING = 22;
const EPS = 1e-6;
/** 試す曲げ角（ラジアン）。 */
const BENDS = [0.3, 0.6, 0.9, 1.2, -0.6, -0.9];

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

export function countCrossings(points: readonly Point[], edges: readonly [number, number][]): number {
    let crossings = 0;
    for (let i = 0; i < edges.length; i++) {
        const e1 = edges[i];
        if (!e1) continue;
        const [a, b] = e1;
        const pa = points[a];
        const pb = points[b];
        if (!pa || !pb) continue;
        for (let j = i + 1; j < edges.length; j++) {
            const e2 = edges[j];
            if (!e2) continue;
            const [c, d] = e2;
            if (a === c || a === d || b === c || b === d) continue;
            const pc = points[c];
            const pd = points[d];
            if (!pc || !pd) continue;
            if (segmentsIntersect(pa, pb, pc, pd)) crossings++;
        }
    }
    return crossings;
}

export function planarTreeInitialPoints(
    count: number,
    edges: readonly [number, number][],
    spreadX: number,
    spreadY: number,
    bend = 0,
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

    visited[0] = true;
    const queue = [0];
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
    const place = (u: number, angleStart: number, angleEnd: number, radius: number, turn: number) => {
        const kids = children[u] ?? [];
        const origin = points[u];
        if (!origin || kids.length === 0) return;
        const total = kids.reduce((sum, v) => sum + (weight[v] ?? 1), 0);
        let cursor = angleStart;
        for (const v of kids) {
            const share = ((angleEnd - angleStart) * (weight[v] ?? 1)) / Math.max(total, 1);
            // 分岐のない鎖は一直線に並ぶため、左右交互に曲げる。
            const mid = cursor + share / 2 + (kids.length === 1 ? bend * turn : 0);
            const target = points[v];
            if (target) {
                target.x = origin.x + Math.cos(mid) * radius * spreadX;
                target.y = origin.y + Math.sin(mid) * radius * spreadY;
            }
            place(v, cursor, cursor + share, radius * 0.92, -turn);
            cursor += share;
        }
    };

    place(0, 0, Math.PI * 2, 1, 1);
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

/** 辺を交差させずに、描画領域の中でノードどうしを離す。 */
export function relaxPlanar(initialPoints: readonly Point[], edges: readonly [number, number][]): Point[] {
    const count = initialPoints.length;
    const points = fit(initialPoints).points.map((p) => ({
        x: p.x - GRAPH_WIDTH / 2,
        y: p.y - GRAPH_HEIGHT / 2,
    }));
    const maxX = GRAPH_WIDTH / 2 - PADDING;
    const maxY = GRAPH_HEIGHT / 2 - PADDING;
    const inside = (x: number, y: number): Point => ({
        x: Math.min(Math.max(x, -maxX), maxX),
        y: Math.min(Math.max(y, -maxY), maxY),
    });
    const steps = 260;
    const repulsion = 6000;
    const maxRepulsion = 10;
    const gravityY = 0.04;
    const springLength = 60;
    const springStrength = 0.15;

    for (let step = 0; step < steps; step++) {
        const cooling = 1 - step / steps;
        for (let i = 0; i < count; i++) {
            const p = points[i];
            if (!p) continue;
            let fx = 0;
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

            for (const [a, b] of edges) {
                if (a !== i && b !== i) continue;
                const q = points[a === i ? b : a];
                if (!q) continue;
                const dx = p.x - q.x;
                const dy = p.y - q.y;
                const distance = Math.max(Math.hypot(dx, dy), 1);
                const f = ((springLength - distance) * springStrength) / distance;
                fx += dx * f;
                fy += dy * f;
            }

            const full = inside(p.x + fx * cooling, p.y + fy * cooling);
            if (!createsCrossing(i, full, points, edges)) {
                p.x = full.x;
                p.y = full.y;
                continue;
            }
            const half = inside(p.x + fx * cooling * 0.5, p.y + fy * cooling * 0.5);
            if (!createsCrossing(i, half, points, edges)) {
                p.x = half.x;
                p.y = half.y;
            }
        }
    }

    return points;
}

/**
 * 線を丸の縁から縁までに縮める。中心から引くと両端が丸に隠れ、伸びる様子が見えない。
 * 縁が重なるほど近い場合は長さ 0 になる。
 */
export function trimEdge(from: Point, to: Point, fromRadius: number, toRadius: number): [Point, Point] {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const distance = Math.max(Math.hypot(dx, dy), 1);
    const start = Math.min(fromRadius / distance, 1);
    const end = Math.max(1 - toRadius / distance, start);
    return [
        { x: from.x + dx * start, y: from.y + dy * start },
        { x: from.x + dx * end, y: from.y + dy * end },
    ];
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

/** 点から線分までの距離。 */
function distanceToSegment(p: Point, a: Point, b: Point): number {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const length2 = Math.max(dx * dx + dy * dy, EPS);
    const t = Math.min(Math.max(((p.x - a.x) * dx + (p.y - a.y) * dy) / length2, 0), 1);
    return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t);
}

/** 最も窮屈な箇所の広さ。辺の長さと、ノードと無関係な辺との距離のうち最小のもの。 */
export function layoutClearance(points: readonly Point[], edges: readonly [number, number][]): number {
    let clearance = Infinity;
    for (const [a, b] of edges) {
        const pa = points[a];
        const pb = points[b];
        if (!pa || !pb) continue;
        clearance = Math.min(clearance, Math.hypot(pa.x - pb.x, pa.y - pb.y));
        for (const [i, p] of points.entries()) {
            if (i !== a && i !== b) clearance = Math.min(clearance, distanceToSegment(p, pa, pb));
        }
    }
    return clearance;
}

/** 鎖の曲げ方を変えて配置し、最もゆとりのあるものを選ぶ。乱数を使わないので、同じ木は常に同じ形になる。 */
export function layoutTree(count: number, edges: readonly [number, number][]): { points: Point[]; height: number } {
    let best = { points: [] as Point[], height: 0 };
    let bestClearance = -1;
    for (const bend of BENDS) {
        const candidate = fit(relaxPlanar(planarTreeInitialPoints(count, edges, 42, 32, bend), edges));
        const clearance = layoutClearance(candidate.points, edges);
        if (clearance > bestClearance) {
            best = candidate;
            bestClearance = clearance;
        }
    }
    return best;
}

/** 横は描画領域の中央に置き、はみ出す場合だけ縮める。高さは図に合わせ、キャプションとの間に空きを作らない。 */
function fit(points: readonly Point[]): { points: Point[]; height: number } {
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const left = Math.min(...xs);
    const right = Math.max(...xs);
    const top = Math.min(...ys);
    const bottom = Math.max(...ys);

    const scaleX = Math.min(1, (GRAPH_WIDTH - PADDING * 2) / Math.max(right - left, 1));
    const scaleY = Math.min(1, (GRAPH_HEIGHT - PADDING * 2) / Math.max(bottom - top, 1));

    return {
        points: points.map((p) => ({
            x: Math.round(GRAPH_WIDTH / 2 + (p.x - (left + right) / 2) * scaleX),
            y: Math.round(PADDING + (p.y - top) * scaleY),
        })),
        height: Math.round(PADDING * 2 + (bottom - top) * scaleY),
    };
}

/**
 * Selects related slides and blog posts for an article while guaranteeing at least
 * `minBlogCount` blogs (when available) and capping slides at `maxSlideCount` within `limit`.
 */
export function selectBlogRelatedItems(input: {
    targetKey: string;
    slides: readonly Slide[];
    blogPosts: readonly BlogPostSummary[];
    slideEmbeddings: Record<string, string>;
    blogEmbeddings: Record<string, string>;
    fallbackRelated?: readonly BlogRelatedPost[];
    config?: BlogRelatedGraphConfig;
}): BlogRelatedCandidate[] {
    const config = input.config ?? BLOG_RELATED_GRAPH_CONFIG;
    const blogByUuid = new Map(input.blogPosts.map((post) => [post.uuid, post]));
    const all = [
        ...input.slides.map((slide) => {
            const b64 = input.slideEmbeddings[slide.id];
            return {
                kind: "slide" as const,
                key: `slide:${slide.id}`,
                idOrSlug: slide.id,
                title: slide.title,
                thumbnailUrl: slide.thumbnailImage ?? null,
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
                thumbnailUrl: post.thumbnailUrl ?? null,
                vector: b64 ? decodeInt8Base64(b64) : null,
            };
        }),
    ];

    const target = all.find((item) => item.key === input.targetKey);
    const candidates: BlogRelatedCandidate[] = target?.vector
        ? all
              .filter((item) => item.key !== input.targetKey && item.vector !== null)
              .map((item) => ({
                  kind: item.kind,
                  key: item.key,
                  idOrSlug: item.idOrSlug,
                  title: item.title,
                  thumbnailUrl: item.thumbnailUrl,
                  score: Number(cosineInt8(target.vector!, item.vector!).toFixed(4)),
              }))
              .sort((a, b) => b.score - a.score)
        : [];

    if (candidates.length === 0) {
        return (input.fallbackRelated ?? []).slice(0, config.limit).map((item) => ({
            kind: "blog" as const,
            key: `blog:${item.uuid}`,
            idOrSlug: item.slug,
            title: item.title || item.slug,
            thumbnailUrl: blogByUuid.get(item.uuid)?.thumbnailUrl ?? null,
            score: 0,
        }));
    }

    const picked: BlogRelatedCandidate[] = [];
    const pickedKeys = new Set<string>();
    let slideCount = 0;

    // 1. Reserve the highest-scoring blog posts up to minBlogCount.
    for (const item of candidates) {
        if (picked.length >= config.limit || picked.length >= config.minBlogCount) break;
        if (item.kind !== "blog") continue;
        picked.push(item);
        pickedKeys.add(item.key);
    }

    // 2. Fill remaining slots by similarity while capping slides at maxSlideCount.
    for (const item of candidates) {
        if (picked.length >= config.limit) break;
        if (pickedKeys.has(item.key)) continue;
        if (item.kind === "slide" && slideCount >= config.maxSlideCount) continue;
        picked.push(item);
        pickedKeys.add(item.key);
        if (item.kind === "slide") slideCount++;
    }

    return picked.sort((a, b) => b.score - a.score);
}

/**
 * Builds a crossing-free spanning tree graph rooted at the current blog post (`nodes[0]`)
 * connecting up to `limit` related blog posts (circle thumbnails) and slides (square thumbnails).
 */
export function buildBlogRelatedGraph(input: {
    currentPost: {
        uuid: string;
        slug: string;
        title: string;
        thumbnailUrl: string | null;
        related: readonly BlogRelatedPost[];
    };
    slides: readonly Slide[];
    blogPosts: readonly BlogPostSummary[];
    slideEmbeddings: Record<string, string>;
    blogEmbeddings: Record<string, string>;
    config?: BlogRelatedGraphConfig;
}): BlogRelatedGraph {
    const targetKey = `blog:${input.currentPost.uuid}`;
    const selected = selectBlogRelatedItems({
        targetKey,
        slides: input.slides,
        blogPosts: input.blogPosts,
        slideEmbeddings: input.slideEmbeddings,
        blogEmbeddings: input.blogEmbeddings,
        fallbackRelated: input.currentPost.related,
        config: input.config,
    });

    if (selected.length === 0) {
        return { nodes: [], edges: [], width: GRAPH_WIDTH, height: GRAPH_HEIGHT };
    }

    const vectorByKey = new Map<string, Int8Array>();
    for (const slide of input.slides) {
        const b64 = input.slideEmbeddings[slide.id];
        const vec = b64 ? decodeInt8Base64(b64) : null;
        if (vec) vectorByKey.set(`slide:${slide.id}`, vec);
    }
    for (const post of input.blogPosts) {
        const b64 = input.blogEmbeddings[post.uuid];
        const vec = b64 ? decodeInt8Base64(b64) : null;
        if (vec) vectorByKey.set(`blog:${post.uuid}`, vec);
    }

    const items: Array<BlogRelatedCandidate & { isCurrent: boolean }> = [
        {
            kind: "blog",
            key: targetKey,
            idOrSlug: input.currentPost.slug,
            title: input.currentPost.title || input.currentPost.slug,
            thumbnailUrl: input.currentPost.thumbnailUrl,
            score: 1,
            isCurrent: true,
        },
        ...selected.map((item) => ({ ...item, isCurrent: false })),
    ];

    // Prim's maximum spanning tree rooted at index 0 (current post).
    const connected = [0];
    const connectedSet = new Set([0]);
    const edges: [number, number][] = [];

    while (connected.length < items.length) {
        let bestFrom = 0;
        let bestTo = -1;
        let bestScore = -Infinity;

        for (let to = 1; to < items.length; to++) {
            if (connectedSet.has(to)) continue;
            const toVec = vectorByKey.get(items[to]!.key);
            if (!toVec) {
                bestFrom = 0;
                bestTo = to;
                bestScore = -1;
                continue;
            }
            for (const from of connected) {
                const fromVec = vectorByKey.get(items[from]!.key);
                const score = fromVec ? cosineInt8(fromVec, toVec) : -1;
                if (score > bestScore) {
                    bestScore = score;
                    bestFrom = from;
                    bestTo = to;
                }
            }
        }

        if (bestTo < 0) break;
        edges.push([bestFrom, bestTo]);
        connected.push(bestTo);
        connectedSet.add(bestTo);
    }

    const { points, height } = layoutTree(items.length, edges);

    return {
        nodes: items.map((item, i) => ({
            ...item,
            x: points[i]?.x ?? Math.round(GRAPH_WIDTH / 2),
            y: points[i]?.y ?? Math.round(height / 2),
        })),
        edges,
        width: GRAPH_WIDTH,
        height,
    };
}
