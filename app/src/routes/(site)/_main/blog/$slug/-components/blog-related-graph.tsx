import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { sva } from "styled-system/css";
import { m } from "@/paraglide/messages";
import type { BlogRelatedGraph as BlogRelatedGraphData, BlogRelatedGraphNode } from "../-functions/blog-related-graph";

const relatedPostsStyles = sva({
    slots: [
        "root",
        "heading",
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
            mt: { base: "8", xl: "0" },
        },
        heading: {
            display: { base: "block", xl: "none" },
            fontSize: "sm",
            fontWeight: "bold",
            color: "fg.muted",
        },
        graph: {
            mx: "auto",
            color: "fg.muted",
            position: { base: "relative", xl: "fixed" },
            left: { xl: "min(calc(50vw + 396px), calc(100vw - 264px))" },
            bottom: { xl: "8" },
            zIndex: { xl: "10" },
            w: "240px",
            mt: { base: "4", xl: "0" },
            "&:not([data-ready]) [data-related-anim]": {
                animationPlayState: "paused",
            },
            "&:not([data-ready]) [data-related-caption]": {
                opacity: 0,
            },
        },
        canvas: {
            position: "relative",
            h: "150px",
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
            transition: "opacity 300ms ease",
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
    onImageSettled,
}: {
    node: BlogRelatedGraphNode;
    imageClass: string;
    loading?: "eager" | "lazy";
    onImageSettled?: () => void;
}) {
    if (!node.thumbnailUrl) {
        return <>{(node.title || node.idOrSlug).slice(0, 1)}</>;
    }
    return (
        <img
            src={node.thumbnailUrl}
            alt=""
            loading={loading}
            data-related-node-key={onImageSettled ? node.key : undefined}
            className={imageClass}
            onLoad={onImageSettled}
            onError={onImageSettled}
        />
    );
}

interface BlogRelatedGraphProps {
    graph: BlogRelatedGraphData;
}

/**
 * Matches blog.nikomaru.dev's RelatedPosts image graph:
 * waits for node thumbnails before growing edges from the root outward.
 */
export default function BlogRelatedGraph({ graph }: BlogRelatedGraphProps) {
    const styles = relatedPostsStyles();
    const [active, setActive] = useState<string | null>(null);
    const graphRef = useRef<HTMLDivElement>(null);
    const [seen, setSeen] = useState(false);

    const expectedImageKeys = useMemo(
        () => new Set(graph.nodes.filter((node) => node.thumbnailUrl).map((node) => node.key)),
        [graph.nodes],
    );
    const settledKeysRef = useRef<Set<string>>(new Set());
    const [imagesReady, setImagesReady] = useState(() => expectedImageKeys.size === 0);

    const markSettled = useCallback(
        (key: string) => {
            if (settledKeysRef.current.has(key)) return;
            settledKeysRef.current.add(key);
            if (settledKeysRef.current.size >= expectedImageKeys.size) {
                setImagesReady(true);
            }
        },
        [expectedImageKeys.size],
    );

    useEffect(() => {
        settledKeysRef.current = new Set();
        if (expectedImageKeys.size === 0) {
            setImagesReady(true);
            return;
        }
        setImagesReady(false);
        const element = graphRef.current;
        if (element) {
            for (const img of element.querySelectorAll<HTMLImageElement>("img[data-related-node-key]")) {
                const key = img.dataset.relatedNodeKey;
                if (key && img.complete) {
                    markSettled(key);
                }
            }
        }
        const timer = window.setTimeout(() => setImagesReady(true), 1000);
        return () => window.clearTimeout(timer);
    }, [expectedImageKeys, markSettled]);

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

    if (graph.nodes.length < 2) return null;

    const isReady = imagesReady && seen;

    return (
        <aside aria-label={m["blog.relatedHeading"]()} className={styles.root}>
            <h2 className={styles.heading}>{m["blog.relatedHeading"]()}</h2>
            <div ref={graphRef} className={styles.graph} data-ready={isReady || undefined}>
                <div className={styles.canvas}>
                    <svg aria-hidden="true" width={graph.width} height={graph.height} className={styles.svg}>
                        {graph.edges.map(([a, b]) => (
                            <line
                                key={`${a}-${b}`}
                                data-related-anim=""
                                x1={graph.nodes[a]?.x}
                                y1={graph.nodes[a]?.y}
                                x2={graph.nodes[b]?.x}
                                y2={graph.nodes[b]?.y}
                                stroke="currentColor"
                                pathLength={1}
                                strokeDasharray={1}
                                className={styles.edge}
                                style={{ animationDelay: `${140 + Math.max(b - 1, 0) * 110}ms` }}
                            />
                        ))}
                    </svg>
                    {graph.nodes.map((node, i) => {
                        const isSlide = node.kind === "slide";
                        const nodeClass = `${styles.node} ${isSlide ? styles.nodeSlide : styles.nodeBlog}`;
                        const imageClass = isSlide ? styles.nodeImageSlide : styles.nodeImageBlog;
                        const label = node.title || node.idOrSlug;
                        const delay = i === 0 ? "0ms" : `${260 + (i - 1) * 110}ms`;
                        const commonProps = {
                            "data-related-anim": "",
                            "data-kind": node.kind,
                            "data-current": node.isCurrent || undefined,
                            "aria-label": label,
                            "aria-current": (i === 0 ? "page" : undefined) as "page" | undefined,
                            className: nodeClass,
                            style: {
                                left: node.x,
                                top: node.y,
                                animationDelay: delay,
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
                                <NodeFace
                                    node={node}
                                    imageClass={imageClass}
                                    loading="eager"
                                    onImageSettled={() => markSettled(node.key)}
                                />
                            </a>
                        ) : (
                            <Link key={node.key} to="/blog/$slug" params={{ slug: node.idOrSlug }} {...commonProps}>
                                <NodeFace
                                    node={node}
                                    imageClass={imageClass}
                                    loading="eager"
                                    onImageSettled={() => markSettled(node.key)}
                                />
                            </Link>
                        );
                    })}
                </div>
                <p aria-hidden="true" data-related-caption="" className={styles.caption}>
                    {active ?? m["blog.relatedHeading"]()}
                </p>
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
                                <Link to="/blog/$slug" params={{ slug: node.idOrSlug }} className={styles.listLink}>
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
