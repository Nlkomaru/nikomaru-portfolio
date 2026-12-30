import { motion } from "motion/react";
import { sva } from "styled-system/css";
import type { BlogPostSummary } from "@/routes/-functions/blog";
import type { Slide } from "../-types/slide";
import BlogCard from "./blog-card";
import SlideCard from "./slide-card";

export type ArchiveEntry =
    | { kind: "slide"; key: string; sortDate: string; slide: Slide }
    | { kind: "blog"; key: string; sortDate: string; post: BlogPostSummary };

const talksYearGroupStyles = sva({
    slots: ["group", "header", "yearLabel", "count", "body"],
    base: {
        group: {
            display: "flex",
            flexDirection: "column",
            gap: "3",
        },
        header: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            w: "full",
            pr: { base: "1", md: "2" },
        },
        yearLabel: {
            fontFamily: "heading",
            fontWeight: "semibold",
            fontSize: { base: "3xl", md: "4xl", lg: "5xl" },
            lineHeight: "1",
            letterSpacing: "-0.035em",
            color: "fg.subtle",
        },
        count: {
            color: "fg.subtle",
            fontFamily: "mono",
            fontSize: { base: "2xs", md: "xs" },
            letterSpacing: "0.1em",
            textTransform: "uppercase",
        },
        body: {
            display: "flex",
            flexDirection: "column",
            p: 0,
            borderBottomWidth: "1px",
            borderColor: "border.muted",
        },
    },
});

const talksYearGroupMotion = {
    hidden: { opacity: 0, y: 24 },
    show: {
        opacity: 1,
        y: 0,
        transition: {
            duration: 0.7,
            ease: "easeOut",
            staggerChildren: 0.085,
        },
    },
};

interface TalksYearGroupProps {
    year: number;
    entries: ArchiveEntry[];
    countLabel: string;
    activeKey?: string | null;
    relatedKeys?: ReadonlySet<string>;
    onActiveChange?: (key: string | null) => void;
}

export default function TalksYearGroup({
    year,
    entries,
    countLabel,
    activeKey,
    relatedKeys,
    onActiveChange,
}: TalksYearGroupProps) {
    const styles = talksYearGroupStyles();

    return (
        <motion.section className={styles.group} variants={talksYearGroupMotion}>
            <div className={styles.header}>
                <h2 className={styles.yearLabel}>{year}</h2>
                <span className={styles.count}>{countLabel}</span>
            </div>
            <div className={styles.body}>
                {entries.map((entry, index) => {
                    const isHighlighted = activeKey === entry.key;
                    const isRelated = relatedKeys?.has(entry.key) ?? false;
                    const handleHover = (active: boolean) => onActiveChange?.(active ? entry.key : null);
                    return entry.kind === "slide" ? (
                        <SlideCard
                            key={entry.key}
                            slide={entry.slide}
                            index={index}
                            isHighlighted={isHighlighted}
                            isRelated={isRelated}
                            onHoverChange={handleHover}
                        />
                    ) : (
                        <BlogCard
                            key={entry.key}
                            post={entry.post}
                            index={index}
                            isHighlighted={isHighlighted}
                            isRelated={isRelated}
                            onHoverChange={handleHover}
                        />
                    );
                })}
            </div>
        </motion.section>
    );
}
