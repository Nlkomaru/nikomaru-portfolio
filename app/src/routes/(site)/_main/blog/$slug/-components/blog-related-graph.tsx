import { Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { sva } from "styled-system/css";
import { m } from "@/paraglide/messages";
import type { BlogRelatedGraph as BlogRelatedGraphData, BlogRelatedGraphNode } from "../-functions/blog-related-graph";

const relatedGraphStyles = sva({
    slots: [
        "root",
        "panel",
        "svg",
        "edge",
        "edgeActive",
        "nodeGroup",
        "shapeSlide",
        "shapeBlog",
        "shapeCurrent",
        "shapeActive",
        "shapeRelated",
        "halo",
        "caption",
        "legend",
        "legendItem",
        "legendSquare",
        "legendCircle",
        "preview",
        "previewGlyphSquare",
        "previewGlyphCircle",
        "previewTitle",
        "list",
        "listLink",
        "listGlyphSquare",
        "listGlyphCircle",
    ],
    base: {
        root: {
            display: "flex",
            flexDirection: "column",
            gap: "4",
        },
        panel: {
            borderWidth: "1px",
            borderColor: "border.muted",
            bg: "bg.subtle",
            overflow: "hidden",
        },
        svg: {
            display: "block",
            w: "full",
            h: "auto",
            minH: "10rem",
        },
        edge: {
            stroke: "border.emphasized",
            strokeWidth: "1.2",
            transition: "stroke 0.2s ease, stroke-width 0.2s ease, opacity 0.2s ease",
        },
        edgeActive: {
            stroke: "red.600",
            strokeWidth: "1.7",
            _dark: {
                stroke: "red.500",
            },
        },
        nodeGroup: {
            cursor: "pointer",
            outline: "none",
            transition: "opacity 0.2s ease",
        },
        shapeSlide: {
            fill: "bg.canvas",
            stroke: "fg.muted",
            strokeWidth: "1.5",
            transition: "fill 0.2s ease, stroke 0.2s ease",
        },
        shapeBlog: {
            fill: "bg.canvas",
            stroke: "fg.muted",
            strokeWidth: "1.5",
            transition: "fill 0.2s ease, stroke 0.2s ease",
        },
        shapeCurrent: {
            fill: "red.600",
            stroke: "red.600",
            _dark: {
                fill: "red.500",
                stroke: "red.500",
            },
        },
        shapeActive: {
            fill: "red.600",
            stroke: "red.600",
            _dark: {
                fill: "red.500",
                stroke: "red.500",
            },
        },
        shapeRelated: {
            stroke: "red.600",
            _dark: {
                stroke: "red.500",
            },
        },
        halo: {
            fill: "red.600",
            opacity: "0.16",
            pointerEvents: "none",
            _dark: {
                fill: "red.500",
                opacity: "0.22",
            },
        },
        caption: {
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "3",
            px: "3.5",
            py: "2",
            borderTopWidth: "1px",
            borderColor: "border.muted",
            bg: "bg.canvas",
            fontFamily: "mono",
            fontSize: "xs",
            lineHeight: "1",
        },
        legend: {
            display: "inline-flex",
            alignItems: "center",
            gap: "3.5",
            color: "fg.muted",
            flexShrink: 0,
        },
        legendItem: {
            display: "inline-flex",
            alignItems: "center",
            gap: "1.5",
        },
        legendSquare: {
            display: "inline-block",
            w: "2.5",
            h: "2.5",
            borderWidth: "1.5px",
            borderColor: "fg.muted",
            borderRadius: "1px",
        },
        legendCircle: {
            display: "inline-block",
            w: "2.5",
            h: "2.5",
            borderWidth: "1.5px",
            borderColor: "fg.muted",
            borderRadius: "full",
        },
        preview: {
            display: "inline-flex",
            alignItems: "center",
            gap: "2",
            minWidth: 0,
            maxW: { base: "full", sm: "62%" },
            color: "fg.subtle",
        },
        previewGlyphSquare: {
            display: "inline-block",
            w: "2",
            h: "2",
            flexShrink: 0,
            bg: "red.600",
            borderRadius: "1px",
            _dark: { bg: "red.500" },
        },
        previewGlyphCircle: {
            display: "inline-block",
            w: "2",
            h: "2",
            flexShrink: 0,
            bg: "red.600",
            borderRadius: "full",
            _dark: { bg: "red.500" },
        },
        previewTitle: {
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            fontFamily: "body",
            fontWeight: "medium",
            fontSize: "xs",
            lineHeight: "1.3",
        },
        list: {
            display: "flex",
            flexDirection: "column",
            gap: "2.5",
        },
        listLink: {
            display: "inline-flex",
            alignItems: "center",
            gap: "2.5",
            width: "fit-content",
            fontSize: "sm",
            fontWeight: "medium",
            color: "fg.subtle",
            paddingBottom: "2px",
            backgroundImage: "linear-gradient({colors.red.600}, {colors.red.600})",
            backgroundRepeat: "no-repeat",
            backgroundPosition: "0 100%",
            backgroundSize: "0% 2px",
            transition: "background-size 0.3s ease",
            _dark: {
                backgroundImage: "linear-gradient({colors.red.500}, {colors.red.500})",
            },
            _hover: {
                backgroundSize: "100% 2px",
            },
            _focusVisible: {
                outline: "2px solid",
                outlineColor: "colorPalette.focusRing",
                outlineOffset: "2px",
                backgroundSize: "100% 2px",
            },
            "&[data-active='true']": {
                backgroundSize: "100% 2px",
            },
        },
        listGlyphSquare: {
            display: "inline-block",
            w: "2",
            h: "2",
            flexShrink: 0,
            borderRadius: "1px",
            borderWidth: "1.5px",
            borderColor: "currentColor",
        },
        listGlyphCircle: {
            display: "inline-block",
            w: "2",
            h: "2",
            flexShrink: 0,
            borderRadius: "full",
            borderWidth: "1.5px",
            borderColor: "currentColor",
        },
    },
});

interface BlogRelatedGraphProps {
    graph: BlogRelatedGraphData;
}

export default function BlogRelatedGraph({ graph }: BlogRelatedGraphProps) {
    const styles = relatedGraphStyles();
    const navigate = useNavigate();
    const [activeKey, setActiveKey] = useState<string | null>(null);

    const activeIndex = useMemo(
        () => (activeKey ? graph.nodes.findIndex((node) => node.key === activeKey) : -1),
        [activeKey, graph.nodes],
    );

    const relatedIndices = useMemo(() => {
        const set = new Set<number>();
        if (activeIndex < 0) return set;
        for (const [from, to] of graph.edges) {
            if (from === activeIndex) set.add(to);
            if (to === activeIndex) set.add(from);
        }
        return set;
    }, [activeIndex, graph.edges]);

    if (graph.nodes.length < 2) return null;

    const previewNode: BlogRelatedGraphNode | undefined =
        (activeIndex >= 0 ? graph.nodes[activeIndex] : undefined) ?? graph.nodes[0];

    const handleOpen = (node: BlogRelatedGraphNode) => {
        if (node.isCurrent) return;
        if (node.kind === "slide") {
            void navigate({ to: "/slide/$", params: { _splat: node.idOrSlug } });
        } else {
            void navigate({ to: "/blog/$slug", params: { slug: node.idOrSlug } });
        }
    };

    return (
        <div className={styles.root}>
            <div className={styles.panel}>
                <svg
                    viewBox={`0 0 ${graph.width} ${graph.height}`}
                    role="group"
                    aria-label={m["blog.relatedHeading"]()}
                    className={styles.svg}
                >
                    <g aria-hidden="true">
                        {graph.edges.map(([fromIdx, toIdx]) => {
                            const from = graph.nodes[fromIdx];
                            const to = graph.nodes[toIdx];
                            if (!from || !to) return null;
                            const isEdgeActive = activeIndex >= 0 && (fromIdx === activeIndex || toIdx === activeIndex);
                            return (
                                <line
                                    key={`${from.key}-${to.key}`}
                                    x1={from.x}
                                    y1={from.y}
                                    x2={to.x}
                                    y2={to.y}
                                    className={isEdgeActive ? `${styles.edge} ${styles.edgeActive}` : styles.edge}
                                    opacity={activeIndex >= 0 && !isEdgeActive ? 0.3 : 1}
                                />
                            );
                        })}
                    </g>
                    <g>
                        {graph.nodes.map((node, idx) => {
                            const isActive = idx === activeIndex;
                            const isRelated = relatedIndices.has(idx);
                            const squareSize = isActive ? 14 : 11;
                            const radius = node.isCurrent ? 7.5 : isActive ? 7.5 : 6;
                            const baseShape = node.kind === "slide" ? styles.shapeSlide : styles.shapeBlog;
                            const shapeClass = `${baseShape}${
                                node.isCurrent
                                    ? ` ${styles.shapeCurrent}`
                                    : isActive
                                      ? ` ${styles.shapeActive}`
                                      : isRelated
                                        ? ` ${styles.shapeRelated}`
                                        : ""
                            }`;

                            return (
                                <g
                                    key={node.key}
                                    className={styles.nodeGroup}
                                    role="link"
                                    tabIndex={0}
                                    aria-label={node.title}
                                    aria-current={node.isCurrent ? "page" : undefined}
                                    data-kind={node.kind}
                                    data-current={node.isCurrent || undefined}
                                    onMouseEnter={() => setActiveKey(node.key)}
                                    onMouseLeave={() => setActiveKey(null)}
                                    onFocus={() => setActiveKey(node.key)}
                                    onBlur={() => setActiveKey(null)}
                                    onClick={() => handleOpen(node)}
                                    onKeyDown={(event) => {
                                        if (event.key === "Enter" || event.key === " ") {
                                            event.preventDefault();
                                            handleOpen(node);
                                        }
                                    }}
                                >
                                    <circle cx={node.x} cy={node.y} r={18} fill="transparent" />
                                    {node.isCurrent || isActive ? (
                                        node.kind === "slide" ? (
                                            <rect
                                                x={node.x - 11}
                                                y={node.y - 11}
                                                width={22}
                                                height={22}
                                                rx={3}
                                                className={styles.halo}
                                            />
                                        ) : (
                                            <circle cx={node.x} cy={node.y} r={13} className={styles.halo} />
                                        )
                                    ) : null}
                                    {node.kind === "slide" ? (
                                        <rect
                                            x={node.x - squareSize / 2}
                                            y={node.y - squareSize / 2}
                                            width={squareSize}
                                            height={squareSize}
                                            rx={2}
                                            className={shapeClass}
                                        />
                                    ) : (
                                        <circle cx={node.x} cy={node.y} r={radius} className={shapeClass} />
                                    )}
                                </g>
                            );
                        })}
                    </g>
                </svg>

                <div className={styles.caption}>
                    <div className={styles.legend}>
                        <span className={styles.legendItem}>
                            <span className={styles.legendSquare} aria-hidden="true" />
                            <span>{m["talks.legendSlides"]()}</span>
                        </span>
                        <span className={styles.legendItem}>
                            <span className={styles.legendCircle} aria-hidden="true" />
                            <span>{m["talks.legendBlog"]()}</span>
                        </span>
                    </div>
                    {previewNode ? (
                        <div className={styles.preview}>
                            <span
                                className={
                                    previewNode.kind === "slide" ? styles.previewGlyphSquare : styles.previewGlyphCircle
                                }
                                aria-hidden="true"
                            />
                            <span className={styles.previewTitle}>{previewNode.title}</span>
                        </div>
                    ) : null}
                </div>
            </div>

            <ul className={styles.list}>
                {graph.nodes.slice(1).map((item) => (
                    <li key={item.key}>
                        {item.kind === "slide" ? (
                            <Link
                                to="/slide/$"
                                params={{ _splat: item.idOrSlug }}
                                className={styles.listLink}
                                data-active={activeKey === item.key}
                                onMouseEnter={() => setActiveKey(item.key)}
                                onMouseLeave={() => setActiveKey(null)}
                                onFocus={() => setActiveKey(item.key)}
                                onBlur={() => setActiveKey(null)}
                            >
                                <span className={styles.listGlyphSquare} aria-hidden="true" />
                                <span>{item.title}</span>
                            </Link>
                        ) : (
                            <Link
                                to="/blog/$slug"
                                params={{ slug: item.idOrSlug }}
                                className={styles.listLink}
                                data-active={activeKey === item.key}
                                onMouseEnter={() => setActiveKey(item.key)}
                                onMouseLeave={() => setActiveKey(null)}
                                onFocus={() => setActiveKey(item.key)}
                                onBlur={() => setActiveKey(null)}
                            >
                                <span className={styles.listGlyphCircle} aria-hidden="true" />
                                <span>{item.title}</span>
                            </Link>
                        )}
                    </li>
                ))}
            </ul>
        </div>
    );
}
