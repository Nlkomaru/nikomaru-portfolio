import { Input, InputGroup } from "@chakra-ui/react";
import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { sva } from "styled-system/css";
import { BLOG_INTEGRATION_ENABLED } from "@/config/blog-integration";
import { m } from "../../../../paraglide/messages";
import { getLocale } from "../../../../paraglide/runtime";
import { blogDateSortKey, type BlogPostSummary } from "@/routes/-functions/blog";
import { getBlogEmbeddings, getBlogPosts } from "@/routes/-functions/blog-server";
import { buildPageHead } from "../../../-functions/seo";
import TalksGraph from "./-components/talks-graph";
import TalksYearGroup, { type ArchiveEntry } from "./-components/talks-year-group";
import { getSlideEmbeddings, getSlides } from "./-functions/get-slides";
import { buildUnifiedTalksGraph, type UnifiedTalksGraph } from "./-functions/talks-graph";
import type { Slide } from "./-types/slide";

type ArchiveFilter = "all" | "slides" | "blog";

const talksPageStyles = sva({
    slots: [
        "root",
        "container",
        "header",
        "headerTitle",
        "headerDescription",
        "controls",
        "controlsLeft",
        "tabs",
        "tab",
        "controlsCount",
        "searchIcon",
        "yearList",
        "empty",
    ],
    base: {
        root: {
            w: "full",
            minH: { base: "calc(100dvh - 3.5rem)", md: "100dvh" },
            flexGrow: 1,
            display: "flex",
            flexDirection: "column",
        },
        container: {
            px: { base: "4", md: "12" },
            py: { base: "12", md: "20" },
            display: "flex",
            flexDirection: "column",
            gap: { base: "14", md: "20" },
        },
        header: {
            display: "flex",
            flexDirection: "column",
            gap: "10",
        },
        headerTitle: {
            fontFamily: "heading",
            fontWeight: "semibold",
            fontSize: { base: "3xl", md: "4xl" },
            lineHeight: "1.05",
            letterSpacing: "-0.025em",
            color: "fg.subtle",
        },
        headerDescription: {
            maxW: "xl",
            fontSize: { base: "md", md: "lg" },
            lineHeight: "1.65",
        },
        controls: {
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "4",
            w: "full",
            borderBottomWidth: "1px",
            borderColor: "border",
        },
        controlsLeft: {
            display: "flex",
            alignItems: "center",
            gap: { base: "4", md: "6" },
        },
        tabs: {
            display: "inline-flex",
            alignItems: "center",
            gap: "4",
        },
        tab: {
            appearance: "none",
            border: 0,
            bg: "transparent",
            cursor: "pointer",
            fontFamily: "mono",
            fontSize: "xs",
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            color: "fg.muted",
            py: "2.5",
            borderBottomWidth: "2px",
            borderBottomColor: "transparent",
            mb: "-1px",
            transition: "color 0.2s ease, border-color 0.2s ease",
            _hover: {
                color: "fg.subtle",
            },
            "&[data-active='true']": {
                color: "fg.subtle",
                borderBottomColor: "red.600",
            },
            _focusVisible: {
                outline: "2px solid",
                outlineColor: "colorPalette.focusRing",
                outlineOffset: "2px",
            },
        },
        controlsCount: {
            display: { base: "none", sm: "inline" },
            color: "fg.muted",
            fontFamily: "mono",
            fontSize: "xs",
            letterSpacing: "0.1em",
            textTransform: "uppercase",
        },
        searchIcon: {
            flexShrink: 0,
            color: "fg.subtle",
        },
        yearList: {
            display: "flex",
            flexDirection: "column",
            gap: { base: "14", md: "20" },
        },
        empty: {
            color: "fg.muted",
            fontFamily: "mono",
            fontSize: "0.75rem",
            textAlign: "center",
            py: "10",
        },
    },
});

const talksHeaderMotion = {
    hidden: { opacity: 0, y: 18 },
    show: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.72, ease: "easeOut" },
    },
};

const talksControlsMotion = {
    hidden: { opacity: 0, y: 12 },
    show: {
        opacity: 1,
        y: 0,
        transition: { delay: 0.14, duration: 0.64, ease: "easeOut" },
    },
};

const talksYearListMotion = {
    hidden: { opacity: 1 },
    show: {
        opacity: 1,
        transition: {
            delayChildren: 0.22,
            staggerChildren: 0.34,
        },
    },
};

export const Route = createFileRoute("/(site)/_main/talks/")({
    loader: async () => {
        const [slides, blogPosts, slideEmbeddings, blogEmbeddings] = await Promise.all([
            getSlides(),
            getBlogPosts(),
            getSlideEmbeddings(),
            getBlogEmbeddings(),
        ]);
        const publicSlides = slides.filter((slide) => slide.type === "public");
        const graph = buildUnifiedTalksGraph({
            slides: publicSlides,
            blogPosts: BLOG_INTEGRATION_ENABLED ? blogPosts : [],
            slideEmbeddings,
            blogEmbeddings: BLOG_INTEGRATION_ENABLED ? blogEmbeddings : {},
        });
        return { slides, blogPosts, graph };
    },
    staleTime: 1000 * 60 * 5,
    head: () =>
        buildPageHead({
            path: "/talks",
            locale: getLocale(),
            title: `${m["talks.archiveTitle"]()} | Nikomaru Portfolio`,
            description: m["talks.archiveDescription"](),
        }),
    component: SlidesPage,
});

function pickYear(raw: string | null | undefined): number {
    if (!raw) return new Date().getFullYear();
    const date = new Date(raw);
    return Number.isNaN(date.getTime()) ? new Date().getFullYear() : date.getFullYear();
}

function groupByYear(entries: ArchiveEntry[]): Array<{ year: number; items: ArchiveEntry[] }> {
    const buckets = new Map<number, ArchiveEntry[]>();
    for (const entry of entries) {
        const year = pickYear(entry.sortDate);
        const list = buckets.get(year) ?? [];
        list.push(entry);
        buckets.set(year, list);
    }
    return Array.from(buckets.entries())
        .map(([year, items]) => ({
            year,
            items: items.sort((a, b) => b.sortDate.localeCompare(a.sortDate)),
        }))
        .sort((a, b) => b.year - a.year);
}

function formatCountLabel(count: number, suffix: string): string {
    return `${String(count).padStart(2, "0")} ${suffix}`;
}

function SlidesPage() {
    const { slides, blogPosts, graph } = Route.useLoaderData() as {
        slides: Slide[];
        blogPosts: BlogPostSummary[];
        graph: UnifiedTalksGraph;
    };
    const styles = talksPageStyles();
    const [query, setQuery] = useState("");
    const [filter, setFilter] = useState<ArchiveFilter>("all");
    const [activeKey, setActiveKey] = useState<string | null>(null);

    const publicSlides = useMemo(() => slides.filter((slide) => slide.type === "public"), [slides]);
    const showBlogTabs = BLOG_INTEGRATION_ENABLED && blogPosts.length > 0;
    const effectiveFilter: ArchiveFilter = showBlogTabs ? filter : "slides";

    const relatedKeys = useMemo(() => {
        const set = new Set<string>();
        if (!activeKey) return set;
        const activeIndex = graph.nodes.findIndex((node) => node.key === activeKey);
        if (activeIndex < 0) return set;
        for (const edge of graph.edges) {
            const neighborIdx = edge.from === activeIndex ? edge.to : edge.to === activeIndex ? edge.from : -1;
            const neighbor = neighborIdx >= 0 ? graph.nodes[neighborIdx] : undefined;
            if (neighbor) set.add(neighbor.key);
        }
        return set;
    }, [activeKey, graph]);

    const entries = useMemo(() => {
        const normalized = query.trim().toLowerCase();
        const result: ArchiveEntry[] = [];

        if (effectiveFilter === "all" || effectiveFilter === "slides") {
            for (const slide of publicSlides) {
                if (normalized) {
                    const haystack = [slide.title, slide.presentationName ?? "", ...slide.tags].join(" ").toLowerCase();
                    if (!haystack.includes(normalized)) continue;
                }
                result.push({
                    kind: "slide",
                    key: `slide:${slide.id}`,
                    sortDate: blogDateSortKey(slide.presentationDate ?? slide.lastUpdate ?? null),
                    slide,
                });
            }
        }

        if (showBlogTabs && (effectiveFilter === "all" || effectiveFilter === "blog")) {
            for (const post of blogPosts) {
                if (normalized) {
                    const haystack = `${post.title} ${post.slug}`.toLowerCase();
                    if (!haystack.includes(normalized)) continue;
                }
                result.push({
                    kind: "blog",
                    key: `blog:${post.uuid}`,
                    sortDate: blogDateSortKey(post.created),
                    post,
                });
            }
        }

        return result;
    }, [publicSlides, blogPosts, query, effectiveFilter, showBlogTabs]);

    const groups = useMemo(() => groupByYear(entries), [entries]);

    const tabItems: Array<{ id: ArchiveFilter; label: string }> = [
        { id: "all", label: m["talks.filterAll"]() },
        { id: "slides", label: m["talks.filterSlides"]() },
        { id: "blog", label: m["talks.filterBlog"]() },
    ];

    return (
        <div className={styles.root}>
            <div className={styles.container}>
                <motion.header className={styles.header} variants={talksHeaderMotion} initial="hidden" animate="show">
                    <h1 className={styles.headerTitle}>{m["talks.archiveTitle"]()}</h1>
                    <p className={styles.headerDescription}>{m["talks.archiveDescription"]()}</p>
                    <TalksGraph
                        graph={graph}
                        activeKey={activeKey}
                        filter={effectiveFilter}
                        showBlogLegend={showBlogTabs}
                        onActiveChange={setActiveKey}
                    />
                </motion.header>

                <motion.div className={styles.controls} variants={talksControlsMotion} initial="hidden" animate="show">
                    <div className={styles.controlsLeft}>
                        {showBlogTabs ? (
                            <div role="tablist" aria-label="Archive filter" className={styles.tabs}>
                                {tabItems.map((tab) => (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        role="tab"
                                        aria-selected={effectiveFilter === tab.id}
                                        data-active={effectiveFilter === tab.id}
                                        className={styles.tab}
                                        onClick={() => setFilter(tab.id)}
                                    >
                                        {tab.label}
                                    </button>
                                ))}
                            </div>
                        ) : null}
                        <span className={styles.controlsCount}>{formatCountLabel(entries.length, "Items")}</span>
                    </div>
                    <InputGroup
                        flexShrink={0}
                        maxW="100%"
                        startElement={<Search size={14} className={styles.searchIcon} aria-hidden />}
                        w={{ base: "11rem", md: "18rem" }}
                    >
                        <Input
                            type="search"
                            variant="flushed"
                            size={{ base: "sm", md: "lg" }}
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder={m["talks.searchPlaceholder"]()}
                            aria-label={m["talks.searchPlaceholder"]()}
                        />
                    </InputGroup>
                </motion.div>

                <motion.div className={styles.yearList} variants={talksYearListMotion} initial="hidden" animate="show">
                    {groups.length === 0 ? (
                        <p className={styles.empty}>— No entries —</p>
                    ) : (
                        groups.map(({ year, items }) => (
                            <TalksYearGroup
                                key={year}
                                year={year}
                                entries={items}
                                countLabel={formatCountLabel(items.length, "Entries")}
                                activeKey={activeKey}
                                relatedKeys={relatedKeys}
                                onActiveChange={setActiveKey}
                            />
                        ))
                    )}
                </motion.div>
            </div>
        </div>
    );
}
