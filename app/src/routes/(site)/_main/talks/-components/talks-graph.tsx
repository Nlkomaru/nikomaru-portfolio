import { useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import { sva } from "styled-system/css";
import { m } from "@/paraglide/messages";
import { formatBlogDateIso } from "@/routes/-functions/blog";
import type { TalksGraphNode, UnifiedTalksGraph } from "../-functions/talks-graph";

const talksGraphStyles = sva({
    slots: [
        "panel",
        "svg",
        "edge",
        "edgeActive",
        "nodeGroup",
        "shapeSlide",
        "shapeBlog",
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
        "previewDate",
        "previewTitle",
    ],
    base: {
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
            minH: "11rem",
        },
        edge: {
            stroke: "border.emphasized",
            strokeWidth: "1.1",
            transition: "stroke 0.2s ease, stroke-width 0.2s ease, opacity 0.2s ease",
        },
        edgeActive: {
            stroke: "red.600",
            strokeWidth: "1.6",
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
            strokeWidth: "1.4",
            transition: "fill 0.2s ease, stroke 0.2s ease",
        },
        shapeBlog: {
            fill: "bg.canvas",
            stroke: "fg.muted",
            strokeWidth: "1.4",
            transition: "fill 0.2s ease, stroke 0.2s ease",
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
            opacity: "0.14",
            pointerEvents: "none",
            _dark: {
                fill: "red.500",
                opacity: "0.2",
            },
        },
        caption: {
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "3",
            px: "4",
            py: "2.5",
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
            gap: "4",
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
            maxW: { base: "full", md: "60%" },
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
        previewDate: {
            color: "fg.muted",
            flexShrink: 0,
            fontVariantNumeric: "tabular-nums",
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
    },
});

interface TalksGraphProps {
    graph: UnifiedTalksGraph;
    activeKey: string | null;
    filter: "all" | "slides" | "blog";
    showBlogLegend: boolean;
    onActiveChange: (key: string | null) => void;
}

export default function TalksGraph({ graph, activeKey, filter, showBlogLegend, onActiveChange }: TalksGraphProps) {
    const styles = talksGraphStyles();
    const navigate = useNavigate();

    const activeIndex = useMemo(
        () => (activeKey ? graph.nodes.findIndex((node) => node.key === activeKey) : -1),
        [activeKey, graph.nodes],
    );

    const relatedIndices = useMemo(() => {
        const set = new Set<number>();
        if (activeIndex < 0) return set;
        for (const edge of graph.edges) {
            if (edge.from === activeIndex) set.add(edge.to);
            if (edge.to === activeIndex) set.add(edge.from);
        }
        return set;
    }, [activeIndex, graph.edges]);

    if (graph.nodes.length === 0) return null;

    const previewNode: TalksGraphNode | undefined =
        (activeIndex >= 0 ? graph.nodes[activeIndex] : undefined) ?? graph.nodes[0];
    const previewDate = previewNode ? formatBlogDateIso(previewNode.date) : null;

    const handleOpen = (node: TalksGraphNode) => {
        if (node.kind === "slide") {
            void navigate({ to: "/slide/$", params: { _splat: node.idOrSlug } });
        } else {
            void navigate({ to: "/blog/$slug", params: { slug: node.idOrSlug } });
        }
    };

    const matchesFilter = (node: TalksGraphNode) =>
        filter === "all" || (filter === "slides" ? node.kind === "slide" : node.kind === "blog");

    return (
        <div className={styles.panel}>
            <svg
                viewBox={`0 0 ${graph.width} ${graph.height}`}
                role="group"
                aria-label={m["talks.graphAriaLabel"]()}
                className={styles.svg}
            >
                <g aria-hidden="true">
                    {graph.edges.map((edge) => {
                        const from = graph.nodes[edge.from];
                        const to = graph.nodes[edge.to];
                        if (!from || !to) return null;
                        const isEdgeActive = activeIndex >= 0 && (edge.from === activeIndex || edge.to === activeIndex);
                        const dimmed = activeIndex >= 0 ? !isEdgeActive : !matchesFilter(from) || !matchesFilter(to);
                        return (
                            <line
                                key={`${from.key}-${to.key}`}
                                x1={from.x}
                                y1={from.y}
                                x2={to.x}
                                y2={to.y}
                                className={isEdgeActive ? `${styles.edge} ${styles.edgeActive}` : styles.edge}
                                opacity={dimmed ? 0.25 : 1}
                            />
                        );
                    })}
                </g>
                <g>
                    {graph.nodes.map((node, idx) => {
                        const isActive = idx === activeIndex;
                        const isRelated = relatedIndices.has(idx);
                        const dimmed = !isActive && !isRelated && !matchesFilter(node);
                        const squareSize = isActive ? 13 : 10;
                        const radius = isActive ? 7 : 5.5;
                        const shapeClass =
                            node.kind === "slide"
                                ? `${styles.shapeSlide}${isActive ? ` ${styles.shapeActive}` : isRelated ? ` ${styles.shapeRelated}` : ""}`
                                : `${styles.shapeBlog}${isActive ? ` ${styles.shapeActive}` : isRelated ? ` ${styles.shapeRelated}` : ""}`;

                        return (
                            <g
                                key={node.key}
                                className={styles.nodeGroup}
                                opacity={dimmed ? 0.25 : 1}
                                role="link"
                                tabIndex={0}
                                aria-label={node.title}
                                data-kind={node.kind}
                                onMouseEnter={() => onActiveChange(node.key)}
                                onMouseLeave={() => onActiveChange(null)}
                                onFocus={() => onActiveChange(node.key)}
                                onBlur={() => onActiveChange(null)}
                                onClick={() => handleOpen(node)}
                                onKeyDown={(event) => {
                                    if (event.key === "Enter" || event.key === " ") {
                                        event.preventDefault();
                                        handleOpen(node);
                                    }
                                }}
                            >
                                <circle cx={node.x} cy={node.y} r={18} fill="transparent" />
                                {isActive ? (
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
                                        <circle cx={node.x} cy={node.y} r={12} className={styles.halo} />
                                    )
                                ) : null}
                                {node.kind === "slide" ? (
                                    <rect
                                        x={node.x - squareSize / 2}
                                        y={node.y - squareSize / 2}
                                        width={squareSize}
                                        height={squareSize}
                                        rx={1.5}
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
                    {showBlogLegend ? (
                        <span className={styles.legendItem}>
                            <span className={styles.legendCircle} aria-hidden="true" />
                            <span>{m["talks.legendBlog"]()}</span>
                        </span>
                    ) : null}
                </div>
                {previewNode ? (
                    <div className={styles.preview}>
                        <span
                            className={
                                previewNode.kind === "slide" ? styles.previewGlyphSquare : styles.previewGlyphCircle
                            }
                            aria-hidden="true"
                        />
                        {previewDate ? <span className={styles.previewDate}>{previewDate}</span> : null}
                        <span className={styles.previewTitle}>{previewNode.title}</span>
                    </div>
                ) : null}
            </div>
        </div>
    );
}
