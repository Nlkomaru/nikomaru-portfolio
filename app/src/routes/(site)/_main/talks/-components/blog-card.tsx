import { Link } from "@tanstack/react-router";
import { motion, useInView } from "motion/react";
import { useRef } from "react";
import { sva } from "styled-system/css";
import { viewTransitionName } from "@/routes/-functions/view-transition-name";
import { m } from "@/paraglide/messages";
import type { BlogPostSummary } from "@/routes/-functions/blog";

const blogCardStyles = sva({
    slots: [
        "root",
        "main",
        "left",
        "indexCol",
        "indexText",
        "dateCol",
        "dateText",
        "textCol",
        "titleLink",
        "right",
        "metaText",
        "thumbLink",
        "thumbImage",
        "thumbFallback",
    ],
    base: {
        root: {
            display: "flex",
            alignItems: "center",
            w: "full",
            py: { base: "2", md: "3" },
            px: { base: "1", md: "2" },
            borderTopWidth: "1px",
            borderColor: "border.muted",
            transition: "background-color 0.2s ease",
            _hover: {
                bg: "red.50/50",
                _dark: {
                    bg: "red.950/25",
                },
            },
            _focusWithin: {
                bg: "red.50/50",
                _dark: {
                    bg: "red.950/25",
                },
            },
        },
        main: {
            display: "flex",
            flex: "1 0 0",
            alignItems: "center",
            justifyContent: "space-between",
            minWidth: 0,
            gap: { base: "3", md: "4" },
            textDecoration: "none",
            color: "inherit",
            outline: "none",
            _focusVisible: {
                outline: "2px solid",
                outlineColor: "colorPalette.focusRing",
                outlineOffset: "2px",
            },
        },
        left: {
            display: "flex",
            alignItems: "center",
            gap: { base: "3", md: "4", lg: "5" },
            minWidth: 0,
            flex: "1 1 auto",
        },
        indexCol: {
            display: { base: "none", md: "flex" },
            alignItems: "center",
            w: "14",
            flexShrink: 0,
        },
        indexText: {
            color: "fg.subtle",
            fontFamily: "mono",
            fontSize: { base: "2xs", md: "xs" },
            letterSpacing: "0.1em",
        },
        dateCol: {
            display: { base: "none", sm: "flex" },
            alignItems: "center",
            w: { sm: "22", md: "36", lg: "40" },
            flexShrink: 0,
        },
        dateText: {
            color: "fg.muted",
            fontFamily: "mono",
            fontSize: { base: "2xs", md: "xs" },
            letterSpacing: "0.1em",
            textTransform: "uppercase",
        },
        textCol: {
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            minWidth: 0,
            flex: "1 1 auto",
        },
        titleLink: {
            color: "fg.subtle",
            fontSize: { base: "sm", md: "md", lg: "lg" },
            fontWeight: "medium",
            lineHeight: "1.35",
            letterSpacing: "-0.025em",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            display: "block",
            width: "fit-content",
            maxW: "full",
        },
        right: {
            display: "flex",
            alignItems: "center",
            gap: { base: "4", md: "6", lg: "8" },
            flexShrink: 0,
        },
        metaText: {
            display: { base: "none", md: "block" },
            color: "colorPalette.fg",
            fontFamily: "mono",
            fontSize: { base: "2xs", lg: "xs" },
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            textAlign: "right",
            whiteSpace: "nowrap",
        },
        thumbLink: {
            position: "relative",
            display: "block",
            w: { base: "32", md: "40", lg: "44" },
            flexShrink: 0,
            aspectRatio: "16 / 9",
            bg: "bg.muted",
            borderRadius: "md",
            borderWidth: "1px",
            borderColor: "border.default",
            overflow: "hidden",
            lineHeight: 0,
            _groupHover: {
                boxShadow: "sm",
            },
        },
        thumbImage: {
            position: "absolute",
            inset: 0,
            w: "full",
            h: "full",
            objectFit: "cover",
            opacity: 0.9,
            pointerEvents: "none",
        },
        thumbFallback: {
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            bg: "bg.subtle",
            color: "fg.muted",
            fontFamily: "mono",
            fontSize: "2xs",
            letterSpacing: "0.14em",
            textTransform: "uppercase",
        },
    },
});

const blogCardMotion = {
    hidden: { opacity: 0, x: -16 },
    show: {
        opacity: 1,
        x: 0,
        transition: { duration: 0.6, ease: "easeOut" },
    },
};

function formatShortDate(raw: string | null): string {
    if (!raw) return "—";
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) return "—";
    const month = date.toLocaleString("en-US", { month: "short" });
    const day = String(date.getDate()).padStart(2, "0");
    return `${month} ${day}`;
}

interface BlogCardProps {
    post: BlogPostSummary;
    index: number;
}

export default function BlogCard({ post, index }: BlogCardProps) {
    const styles = blogCardStyles();
    const rootRef = useRef<HTMLDivElement | null>(null);
    const inView = useInView(rootRef, { once: true, margin: "-8% 0px" });

    return (
        <motion.div
            ref={rootRef}
            className={styles.root}
            variants={blogCardMotion}
            initial="hidden"
            animate={inView ? "show" : "hidden"}
            layout="position"
        >
            <Link to="/blog/$slug" params={{ slug: post.slug }} viewTransition className={`group ${styles.main}`}>
                <div className={styles.left}>
                    <div className={styles.indexCol}>
                        <span className={styles.indexText}>{String(index + 1).padStart(2, "0")}</span>
                    </div>
                    <div className={styles.dateCol}>
                        <span className={styles.dateText}>{formatShortDate(post.created)}</span>
                    </div>
                    <div className={styles.textCol}>
                        <span
                            className={styles.titleLink}
                            data-view-transition="title"
                            style={{ viewTransitionName: viewTransitionName("title", post.slug) }}
                        >
                            {post.title || post.slug}
                        </span>
                    </div>
                </div>
                <div className={styles.right}>
                    <span className={styles.metaText}>{m["talks.blogBadge"]()}</span>
                    <span className={styles.thumbLink} aria-hidden="true">
                        {post.thumbnailUrl ? (
                            <img
                                src={post.thumbnailUrl}
                                alt=""
                                width={576}
                                height={324}
                                loading="lazy"
                                decoding="async"
                                className={styles.thumbImage}
                            />
                        ) : (
                            <span className={styles.thumbFallback}>{m["talks.blogBadge"]()}</span>
                        )}
                    </span>
                </div>
            </Link>
        </motion.div>
    );
}
