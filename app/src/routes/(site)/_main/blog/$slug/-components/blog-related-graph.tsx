import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { sva } from "styled-system/css";
import { m } from "@/paraglide/messages";
import { viewTransitionName } from "@/routes/-functions/view-transition-name";
import type { BlogRelatedGraph as BlogRelatedGraphData, BlogRelatedGraphNode } from "../-functions/blog-related-graph";

/** 線が親から子へ届くまでの時間。子の丸は届いてから現れる。 */
const EDGE_MS = 280;
/** 1 つ生えてから次の線が伸び始めるまでの時間。 */
const STEP_MS = 400;
/** 前の記事から残ったノードが新しい位置へほぼ移り終わり、線を引き始めるまでの時間。 */
const MOVE_MS = 340;
/** 残ったノードへの線を引く間隔。すでに見えているため、画像も出現も待たない。 */
const KEPT_STEP_MS = 120;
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
            w: "240px",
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
            animation: "related-edge-draw 280ms cubic-bezier(0.65, 0, 0.35, 1) backwards",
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
            boxShadow: "0 0 0 5px {colors.bg.canvas}",
            animation: "related-node-appear 450ms cubic-bezier(0.22, 1, 0.36, 1) backwards",
            transition: "scale 300ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 200ms ease",
            _hover: {
                scale: "1.12",
                boxShadow: "0 0 0 2px {colors.bg.canvas}, 0 0 0 3.5px {colors.fg}, 0 0 0 7px {colors.bg.canvas}",
            },
            _focusVisible: {
                outline: "none",
                boxShadow: "0 0 0 2px {colors.bg.canvas}, 0 0 0 3.5px {colors.fg}, 0 0 0 7px {colors.bg.canvas}",
            },
            _active: {
                scale: "0.94",
            },
            "&[aria-current='page']": {
                boxShadow: "0 0 0 2px {colors.bg.canvas}, 0 0 0 3.5px {colors.red.600}, 0 0 0 7px {colors.bg.canvas}",
                _dark: {
                    boxShadow:
                        "0 0 0 2px {colors.bg.canvas}, 0 0 0 3.5px {colors.red.500}, 0 0 0 7px {colors.bg.canvas}",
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
 * grows one node at a time from the current post outward. Each step waits for that
 * node's thumbnail, draws the edge from its parent, then shows the node. Nodes that were
 * already in the previous post's graph slide to their new position instead.
 */
export default function BlogRelatedGraph({ graph }: BlogRelatedGraphProps) {
    const styles = relatedPostsStyles();
    const [active, setActive] = useState<string | null>(null);
    const graphRef = useRef<HTMLDivElement>(null);
    const [seen, setSeen] = useState(false);
    /** 生えた順に数えたノード数。 */
    const [grown, setGrown] = useState(0);
    const [kept] = useState(previousKeys);
    // edges は親から子の順に並ぶため、そのまま生える順番になる。
    const order = useMemo(() => [0, ...graph.edges.map(([, child]) => child)], [graph.edges]);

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
            setGrown(order.length);
            return;
        }
        let cancelled = false;
        const deadline = sleep(IMAGE_DEADLINE_MS);
        const grow = async () => {
            if (graph.nodes.some((node) => kept.has(node.key))) await sleep(MOVE_MS);
            for (const [step, index] of order.entries()) {
                const isKept = kept.has(graph.nodes[index]?.key ?? "");
                const image = element.querySelector<HTMLImageElement>(`[data-node-index="${index}"] img`);
                if (!isKept) await Promise.race([image?.decode().catch(() => undefined), deadline]);
                if (cancelled) return;
                setGrown(step + 1);
                await sleep(isKept ? KEPT_STEP_MS : STEP_MS);
            }
        };
        void grow();
        return () => {
            cancelled = true;
        };
    }, [seen, order, graph.nodes, kept]);

    if (graph.nodes.length < 2) return null;

    return (
        <aside aria-label={m["blog.relatedHeading"]()} className={styles.root}>
            <h2 className={styles.heading}>{m["blog.relatedHeading"]()}</h2>
            <div className={styles.rail}>
                <div ref={graphRef} className={styles.graph}>
                    <div className={styles.canvas} style={{ height: graph.height }}>
                        <svg aria-hidden="true" width={graph.width} height={graph.height} className={styles.svg}>
                            {graph.edges.map(([a, b], i) => (
                                <line
                                    key={`${a}-${b}`}
                                    data-related-anim=""
                                    data-grown={grown > i + 1 || undefined}
                                    x1={graph.nodes[a]?.x}
                                    y1={graph.nodes[a]?.y}
                                    x2={graph.nodes[b]?.x}
                                    y2={graph.nodes[b]?.y}
                                    stroke="currentColor"
                                    pathLength={1}
                                    strokeDasharray={1}
                                    className={styles.edge}
                                />
                            ))}
                        </svg>
                        {graph.nodes.map((node, i) => {
                            const isSlide = node.kind === "slide";
                            const nodeClass = `${styles.node} ${isSlide ? styles.nodeSlide : styles.nodeBlog}`;
                            const imageClass = isSlide ? styles.nodeImageSlide : styles.nodeImageBlog;
                            const label = node.title || node.idOrSlug;
                            const commonProps = {
                                "data-related-anim": "",
                                "data-node-index": i,
                                "data-grown": kept.has(node.key) || grown > order.indexOf(i) || undefined,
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
                                    animationDelay: i === 0 ? "0ms" : `${EDGE_MS}ms`,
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
