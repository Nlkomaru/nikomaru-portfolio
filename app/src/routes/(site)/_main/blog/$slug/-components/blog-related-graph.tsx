import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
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
            right: { xl: "6" },
            bottom: { xl: "4" },
            zIndex: { xl: "10" },
            w: "240px",
            mt: { base: "4", xl: "0" },
            "@media (width < 1280px)": {
                "&:not([data-seen]) [data-related-anim]": {
                    animationPlayState: "paused",
                },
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
            strokeDasharray: "1",
            animation: "related-edge-draw 450ms cubic-bezier(0.22, 1, 0.36, 1) backwards",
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

function NodeFace({ node, imageClass }: { node: BlogRelatedGraphNode; imageClass: string }) {
    if (!node.thumbnailUrl) {
        return <>{(node.title || node.idOrSlug).slice(0, 1)}</>;
    }
    return <img src={node.thumbnailUrl} alt="" loading="lazy" className={imageClass} />;
}

interface BlogRelatedGraphProps {
    graph: BlogRelatedGraphData;
}

/**
 * Matches blog.nikomaru.dev's RelatedPosts image graph:
 * blog posts are circular thumbnails, slides are square thumbnails,
 * floating bottom-right on xl viewports and inline with a thumbnail list below xl.
 */
export default function BlogRelatedGraph({ graph }: BlogRelatedGraphProps) {
    const styles = relatedPostsStyles();
    const [active, setActive] = useState<string | null>(null);
    const graphRef = useRef<HTMLDivElement>(null);
    const [seen, setSeen] = useState(false);

    useEffect(() => {
        const element = graphRef.current;
        if (!element) return;
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry?.isIntersecting) setSeen(true);
            },
            { threshold: 0.5 },
        );
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    if (graph.nodes.length < 2) return null;

    return (
        <aside aria-label={m["blog.relatedHeading"]()} className={styles.root}>
            <h2 className={styles.heading}>{m["blog.relatedHeading"]()}</h2>
            <div ref={graphRef} className={styles.graph} data-seen={seen || undefined}>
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
                                className={styles.edge}
                                style={{ animationDelay: `${340 + b * 120}ms` }}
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
                            "data-kind": node.kind,
                            "data-current": node.isCurrent || undefined,
                            "aria-label": label,
                            "aria-current": (i === 0 ? "page" : undefined) as "page" | undefined,
                            className: nodeClass,
                            style: {
                                left: node.x,
                                top: node.y,
                                animationDelay: `${400 + i * 120}ms`,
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
                                <NodeFace node={node} imageClass={imageClass} />
                            </a>
                        ) : (
                            <Link key={node.key} to="/blog/$slug" params={{ slug: node.idOrSlug }} {...commonProps}>
                                <NodeFace node={node} imageClass={imageClass} />
                            </Link>
                        );
                    })}
                </div>
                <p aria-hidden="true" className={styles.caption}>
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
