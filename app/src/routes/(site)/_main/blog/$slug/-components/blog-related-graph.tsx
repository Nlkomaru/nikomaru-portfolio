import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { sva } from "styled-system/css";
import { m } from "@/paraglide/messages";
import { viewTransitionName } from "@/routes/-functions/view-transition-name";
import { trimEdge } from "../-functions/blog-related-graph";
import type { BlogRelatedGraph as BlogRelatedGraphData, BlogRelatedGraphNode } from "../-functions/blog-related-graph";

/** ノードの半径 (14px) と、線との隙間。 */
const NODE_RADIUS = 17;
/** 表示中の記事は外側に輪 (3.5px) が付く。 */
const CURRENT_RADIUS = 20;
/** 次のノードが生え始めるまでの間隔。 */
const STAGGER_MS = 120;
/** 線が伸び始めてから、その先の丸が現れるまでの時間。 */
const NODE_DELAY_MS = 120;
/** 前の記事から残ったノードが新しい位置へほぼ移り終わり、線を引き始めるまでの時間。 */
const MOVE_MS = 340;
/** 画像がこの時間内に揃わなければ、待たずに残りを生やす。 */
const IMAGE_DEADLINE_MS = 4000;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** 直前の記事の図にあったノード。記事ごとに再マウントされるため、モジュールに持つ。 */
let previousKeys: ReadonlySet<string> = new Set();

const relatedPostsStyles = sva({
    slots: [
        "root",
        "heading",
        "rail",
        "graph",
        "canvas",
        "svg",
        "edge",
        "node",
        "nodeBlog",
        "nodeSlide",
        "nodeImageBlog",
        "nodeImageSlide",
        "caption",
        "list",
        "listLink",
        "listFace",
        "listFaceBlog",
        "listFaceSlide",
        "listTitle",
    ],
    base: {
        root: {
            // xl では中身が流れから外れるため、空の要素に付く親の gap (12) を打ち消す。
            mt: { base: "8", xl: "-12" },
        },
        heading: {
            display: { base: "block", xl: "none" },
            fontSize: "sm",
            fontWeight: "bold",
            color: "fg.muted",
        },
        rail: {
            position: { base: "static", xl: "absolute" },
            top: { xl: "0" },
            bottom: { xl: "0" },
            right: { xl: "0" },
            // 本文 (42.5rem から左右の px 2rem を引いた幅) の右端から画面の右端まで。
            w: { xl: "calc(50% - 19.25rem)" },
            display: { xl: "flex" },
            flexDirection: { xl: "column" },
            pb: { xl: "4" },
            pointerEvents: { xl: "none" },
            zIndex: { xl: "10" },
        },
        graph: {
            mx: "auto",
            color: "fg.muted",
            position: { base: "relative", xl: "sticky" },
            bottom: { xl: "4" },
            mt: { base: "4", xl: "auto" },
            w: "272px",
            pointerEvents: "auto",
            "& [data-kept]": {
                animation: "none",
            },
            "& [data-related-anim]:not([data-grown])": {
                visibility: "hidden",
                animation: "none",
            },
        },
        canvas: {
            position: "relative",
        },
        svg: {
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
        },
        edge: {
            animation: "related-edge-draw 420ms cubic-bezier(0.22, 1, 0.36, 1) backwards",
        },
        node: {
            position: "absolute",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            w: "7",
            h: "7",
            transform: "translate(-50%, -50%)",
            bg: "bg.muted",
            fontSize: "xs",
            fontWeight: "bold",
            color: "fg.muted",
            overflow: "hidden",
            textDecoration: "none",

            animation: "related-node-appear 450ms cubic-bezier(0.22, 1, 0.36, 1) backwards",
            transition: "scale 300ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 200ms ease",
            _hover: {
                scale: "1.12",
                boxShadow: "0 0 0 2px {colors.bg.canvas}, 0 0 0 3.5px {colors.fg}",
            },
            _focusVisible: {
                outline: "none",
                boxShadow: "0 0 0 2px {colors.bg.canvas}, 0 0 0 3.5px {colors.fg}",
            },
            _active: {
                scale: "0.94",
            },
            "&[aria-current='page']": {
                boxShadow: "0 0 0 2px {colors.bg.canvas}, 0 0 0 3.5px {colors.red.600}",
                _dark: {
                    boxShadow: "0 0 0 2px {colors.bg.canvas}, 0 0 0 3.5px {colors.red.500}",
                },
            },
        },
        nodeBlog: {
            borderRadius: "full",
        },
        nodeSlide: {
            borderRadius: "md",
        },
        nodeImageBlog: {
            w: "full",
            h: "full",
            objectFit: "cover",
            borderRadius: "full",
            pointerEvents: "none",
        },
        nodeImageSlide: {
            w: "full",
            h: "full",
            objectFit: "cover",
            borderRadius: "md",
            pointerEvents: "none",
        },
        caption: {
            display: { base: "none", xl: "-webkit-box" },
            overflow: "hidden",
            WebkitBoxOrient: "vertical",
            WebkitLineClamp: 2,
            h: "2lh",
            textAlign: "center",
            fontSize: "xs",
            lineHeight: "1.6",
            color: "fg.muted",
            mt: "1",
        },
        list: {
            display: { base: "flex", xl: "none" },
            flexDirection: "column",
            gap: "3",
            mt: "4",
            fontSize: "sm",
            lineHeight: "1.65",
        },
        listLink: {
            display: "flex",
            alignItems: "center",
            gap: "3",
            width: "fit-content",
            maxW: "full",
            color: "fg.subtle",
            textDecoration: "none",
            "&:hover [data-related-title], &:focus-visible [data-related-title]": {
                backgroundSize: "100% 2px",
            },
            _focusVisible: {
                outline: "2px solid",
                outlineColor: "colorPalette.focusRing",
                outlineOffset: "2px",
            },
        },
        listFace: {
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            w: "6",
            h: "6",
            flexShrink: 0,
            overflow: "hidden",
            bg: "bg.muted",
            fontSize: "xs",
            fontWeight: "bold",
            color: "fg.muted",
        },
        listFaceBlog: {
            borderRadius: "full",
        },
        listFaceSlide: {
            borderRadius: "md",
        },
        listTitle: {
            paddingBottom: "2px",
            backgroundImage: "linear-gradient({colors.red.600}, {colors.red.600})",
            backgroundRepeat: "no-repeat",
            backgroundPosition: "0 100%",
            backgroundSize: "0% 2px",
            transition: "background-size 0.3s ease",
            _dark: {
                backgroundImage: "linear-gradient({colors.red.500}, {colors.red.500})",
            },
        },
    },
});

function NodeFace({
    node,
    imageClass,
    loading = "lazy",
}: {
    node: BlogRelatedGraphNode;
    imageClass: string;
    loading?: "eager" | "lazy";
}) {
    if (!node.thumbnailUrl) {
        return <>{(node.title || node.idOrSlug).slice(0, 1)}</>;
    }
    return <img src={node.thumbnailUrl} alt="" loading={loading} className={imageClass} />;
}

interface BlogRelatedGraphProps {
    graph: BlogRelatedGraphData;
}

/**
 * Matches blog.nikomaru.dev's RelatedPosts image graph:
 * grows outward from the current post, one node after another. Each node waits for its
 * parent and its own thumbnail, then follows the edge drawn from the parent. Nodes that were
 * already in the previous post's graph slide to their new position instead.
 */
export default function BlogRelatedGraph({ graph }: BlogRelatedGraphProps) {
    const styles = relatedPostsStyles();
    const [active, setActive] = useState<string | null>(null);
    const graphRef = useRef<HTMLDivElement>(null);
    const [seen, setSeen] = useState(false);
    /** 生えたノードの添字。 */
    const [grown, setGrown] = useState<ReadonlySet<number>>(new Set());
    const [kept] = useState(previousKeys);

    useEffect(() => {
        previousKeys = new Set(graph.nodes.map((node) => node.key));
        return () => {
            previousKeys = new Set();
        };
    }, [graph.nodes]);

    useEffect(() => {
        const element = graphRef.current;
        if (!element) return;
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry?.isIntersecting) setSeen(true);
            },
            { threshold: 0.1 },
        );
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        const element = graphRef.current;
        if (!seen || !element) return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            setGrown(new Set(graph.nodes.keys()));
            return;
        }
        let cancelled = false;
        const deadline = sleep(IMAGE_DEADLINE_MS);
        const base = graph.nodes.some((node) => kept.has(node.key)) ? MOVE_MS : 0;
        /** 親と自分の画像だけを待つ。遅い画像があっても、関係のない枝は先に生える。 */
        const grow = async (index: number, step: number, parent?: Promise<void>) => {
            const image = element.querySelector<HTMLImageElement>(`[data-node-index="${index}"] img`);
            await Promise.all([
                sleep(base + step * STAGGER_MS),
                parent?.then(() => sleep(STAGGER_MS)),
                Promise.race([image?.decode().catch(() => undefined), deadline]),
            ]);
            if (!cancelled) setGrown((current) => new Set(current).add(index));
        };
        // edges は親から子の順に並ぶため、親は必ず先に登録されている。
        const growing = new Map([[0, grow(0, 0)]]);
        for (const [i, [parent, child]] of graph.edges.entries()) {
            growing.set(child, grow(child, i + 1, growing.get(parent)));
        }
        return () => {
            cancelled = true;
        };
    }, [seen, graph, kept]);

    if (graph.nodes.length < 2) return null;

    return (
        <aside aria-label={m["blog.relatedHeading"]()} className={styles.root}>
            <h2 className={styles.heading}>{m["blog.relatedHeading"]()}</h2>
            <div className={styles.rail}>
                <div ref={graphRef} className={styles.graph}>
                    <div className={styles.canvas} style={{ height: graph.height }}>
                        <svg aria-hidden="true" width={graph.width} height={graph.height} className={styles.svg}>
                            {graph.edges.map(([a, b]) => {
                                const from = graph.nodes[a];
                                const to = graph.nodes[b];
                                if (!from || !to) return null;
                                const [start, end] = trimEdge(
                                    from,
                                    to,
                                    a === 0 ? CURRENT_RADIUS : NODE_RADIUS,
                                    NODE_RADIUS,
                                );
                                return (
                                    <line
                                        key={`${a}-${b}`}
                                        data-related-anim=""
                                        data-grown={grown.has(b) || undefined}
                                        x1={start.x}
                                        y1={start.y}
                                        x2={end.x}
                                        y2={end.y}
                                        stroke="currentColor"
                                        pathLength={1}
                                        strokeDasharray={1}
                                        className={styles.edge}
                                    />
                                );
                            })}
                        </svg>
                        {graph.nodes.map((node, i) => {
                            const isSlide = node.kind === "slide";
                            const nodeClass = `${styles.node} ${isSlide ? styles.nodeSlide : styles.nodeBlog}`;
                            const imageClass = isSlide ? styles.nodeImageSlide : styles.nodeImageBlog;
                            const label = node.title || node.idOrSlug;
                            const commonProps = {
                                "data-related-anim": "",
                                "data-node-index": i,
                                "data-grown": kept.has(node.key) || grown.has(i) || undefined,
                                "data-kept": kept.has(node.key) || undefined,
                                "data-view-transition": "node",
                                "data-kind": node.kind,
                                "data-current": node.isCurrent || undefined,
                                "aria-label": label,
                                "aria-current": (i === 0 ? "page" : undefined) as "page" | undefined,
                                className: nodeClass,
                                style: {
                                    left: node.x,
                                    top: node.y,
                                    viewTransitionName: viewTransitionName("node", node.key),
                                    animationDelay: i === 0 ? "0ms" : `${NODE_DELAY_MS}ms`,
                                },
                                onMouseEnter: () => setActive(label),
                                onMouseLeave: () => setActive(null),
                                onFocus: () => setActive(label),
                                onBlur: () => setActive(null),
                            };

                            return isSlide ? (
                                <a
                                    key={node.key}
                                    href={`/slide/${node.idOrSlug}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    {...commonProps}
                                >
                                    <NodeFace node={node} imageClass={imageClass} loading="eager" />
                                </a>
                            ) : (
                                <Link
                                    key={node.key}
                                    to="/blog/$slug"
                                    params={{ slug: node.idOrSlug }}
                                    viewTransition
                                    {...commonProps}
                                >
                                    <NodeFace node={node} imageClass={imageClass} loading="eager" />
                                </Link>
                            );
                        })}
                    </div>
                    <p aria-hidden="true" className={styles.caption}>
                        {active ?? m["blog.relatedHeading"]()}
                    </p>
                </div>
            </div>
            <ul className={styles.list}>
                {graph.nodes.slice(1).map((node) => {
                    const isSlide = node.kind === "slide";
                    const faceClass = `${styles.listFace} ${isSlide ? styles.listFaceSlide : styles.listFaceBlog}`;
                    const imageClass = isSlide ? styles.nodeImageSlide : styles.nodeImageBlog;
                    const label = node.title || node.idOrSlug;

                    return (
                        <li key={node.key}>
                            {isSlide ? (
                                <a
                                    href={`/slide/${node.idOrSlug}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={styles.listLink}
                                >
                                    <span aria-hidden="true" className={faceClass}>
                                        <NodeFace node={node} imageClass={imageClass} />
                                    </span>
                                    <span data-related-title="" className={styles.listTitle}>
                                        {label}
                                    </span>
                                </a>
                            ) : (
                                <Link
                                    to="/blog/$slug"
                                    params={{ slug: node.idOrSlug }}
                                    viewTransition
                                    className={styles.listLink}
                                >
                                    <span aria-hidden="true" className={faceClass}>
                                        <NodeFace node={node} imageClass={imageClass} />
                                    </span>
                                    <span data-related-title="" className={styles.listTitle}>
                                        {label}
                                    </span>
                                </Link>
                            )}
                        </li>
                    );
                })}
            </ul>
        </aside>
    );
}
