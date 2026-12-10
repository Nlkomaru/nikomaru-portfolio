import { Input, InputGroup } from "@chakra-ui/react";
import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { sva } from "styled-system/css";
import { m } from "../../../../paraglide/messages";
import { getLocale } from "../../../../paraglide/runtime";
import { buildPageHead } from "../../../-functions/seo";
import TalksYearGroup from "./-components/talks-year-group";
import { getSlides } from "./-functions/get-slides";
import type { Slide } from "./-types/slide";

// Figma「Presentation history」アーカイブ画面のレイアウト定義。
const talksPageStyles = sva({
    slots: [
        "root",
        "container",
        "header",
        "headerEyebrow",
        "headerTitle",
        "headerDescription",
        "controls",
        "controlsCount",
        "searchIcon",
        "yearList",
        "empty",
    ],
    base: {
        root: {
            w: "full",
            // レイアウト移行後も本文の最小高さを従来どおり確保する（flex: 1 + minH: 0 だと basis 0 気味に潰れて見えることがある）。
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
            alignItems: "center",
            justifyContent: "space-between",
            gap: "4",
            w: "full",
            borderBottomWidth: "1px",
            borderColor: "border",
        },
        controlsCount: {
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
    loader: () => getSlides(),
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

// スライドからグルーピング用の年を取り出す（プレゼン日 > 最終更新日の優先順）。
function pickYear(slide: Slide): number {
    const raw = slide.presentationDate ?? slide.lastUpdate;
    if (!raw) {
        return new Date().getFullYear();
    }
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) {
        return new Date().getFullYear();
    }
    return date.getFullYear();
}

// 全件を年ごとにグルーピングする。並びは新しい年が先頭に来るように降順で返す。
function groupByYear(slides: Slide[]): Array<{ year: number; items: Slide[] }> {
    const buckets = new Map<number, Slide[]>();
    for (const slide of slides) {
        const year = pickYear(slide);
        const list = buckets.get(year) ?? [];
        list.push(slide);
        buckets.set(year, list);
    }
    return Array.from(buckets.entries())
        .map(([year, items]) => ({ year, items }))
        .sort((a, b) => b.year - a.year);
}

// 表示桁数を揃えた件数ラベル（"03 ITEMS" / "12 ENTRIES" 風）を生成する。
function formatCountLabel(count: number, suffix: string): string {
    return `${String(count).padStart(2, "0")} ${suffix}`;
}

function SlidesPage() {
    const slides = Route.useLoaderData() as Slide[];
    const styles = talksPageStyles();
    const [query, setQuery] = useState("");

    // 公開済みスライドのみ表示する（draftは含めるがprivateは事前に除外済み）。
    const publicSlides = useMemo(() => slides.filter((slide) => slide.type === "public"), [slides]);

    // 検索クエリ（タイトル / プレゼン名 / タグ）でフィルタ。
    const filteredSlides = useMemo(() => {
        const normalized = query.trim().toLowerCase();
        if (normalized.length === 0) {
            return publicSlides;
        }
        return publicSlides.filter((slide) => {
            const haystack = [slide.title, slide.presentationName ?? "", ...slide.tags].join(" ").toLowerCase();
            return haystack.includes(normalized);
        });
    }, [publicSlides, query]);

    const groups = useMemo(() => groupByYear(filteredSlides), [filteredSlides]);

    return (
        <div className={styles.root}>
            <div className={styles.container}>
                <motion.header className={styles.header} variants={talksHeaderMotion} initial="hidden" animate="show">
                    <h1 className={styles.headerTitle}>{m["talks.archiveTitle"]()}</h1>
                    <p className={styles.headerDescription}>{m["talks.archiveDescription"]()}</p>
                </motion.header>

                <motion.div className={styles.controls} variants={talksControlsMotion} initial="hidden" animate="show">
                    <span className={styles.controlsCount}>{formatCountLabel(publicSlides.length, "Items")}</span>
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
                                slides={items}
                                countLabel={formatCountLabel(items.length, "Entries")}
                            />
                        ))
                    )}
                </motion.div>
            </div>
        </div>
    );
}
