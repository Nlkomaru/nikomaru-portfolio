import { sva } from "styled-system/css";
import type { Slide } from "../-types/slide";

const slideCardBodyStyles = sva({
    slots: [
        "indexCol",
        "indexText",
        "dateCol",
        "dateText",
        "textCol",
        "titleLink",
        "titleText",
        "linkRow",
        "linkText",
        "textLink",
    ],
    base: {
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
            gap: "1.5",
            minWidth: 0,
            flex: "1 1 auto",
        },
        titleLink: {
            display: "block",
            width: "fit-content",
            maxW: "full",
            textDecoration: "none",
            outline: "none",
            _after: {
                content: '""',
                position: "absolute",
                inset: 0,
                zIndex: 1,
            },
            "&:hover > span, &:focus-visible > span": {
                backgroundSize: "100% 2px",
            },
            "&:focus-visible > span": {
                outline: "2px solid",
                outlineColor: "colorPalette.focusRing",
                outlineOffset: "2px",
            },
        },
        titleText: {
            display: "block",
            color: "fg.subtle",
            fontSize: { base: "sm", md: "md", lg: "lg" },
            fontWeight: "medium",
            lineHeight: "1.35",
            letterSpacing: "-0.025em",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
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
        linkRow: {
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: "2",
        },
        linkText: {
            fontSize: { base: "xs", md: "sm" },
            lineHeight: "1.45",
            color: "fg.muted",
        },
        textLink: {
            position: "relative",
            zIndex: 2,
            width: "fit-content",
            fontSize: { base: "xs", md: "sm" },
            lineHeight: "1.45",
            textDecoration: "none",
            paddingBottom: "2px",
            backgroundImage:
                "linear-gradient({colors.red.600}, {colors.red.600}), linear-gradient({colors.gray.300}, {colors.gray.300})",
            backgroundRepeat: "no-repeat",
            backgroundPosition: "0 100%, 0 100%",
            backgroundSize: "0% 2px, 100% 2px",
            transition: "background-size 0.3s ease, color 0.2s ease",
            _dark: {
                backgroundImage:
                    "linear-gradient({colors.red.500}, {colors.red.500}), linear-gradient({colors.gray.700}, {colors.gray.700})",
            },
            _focusVisible: {
                outline: "2px solid",
                outlineColor: "colorPalette.focusRing",
                outlineOffset: "2px",
                backgroundSize: "100% 2px, 100% 2px",
            },
            _hover: {
                backgroundSize: "100% 2px, 100% 2px",
            },
        },
    },
});

interface SlideCardBodyProps {
    slide: Slide;
    indexLabel: string;
    dateLabel: string;
}

export default function SlideCardBody({ slide, indexLabel, dateLabel }: SlideCardBodyProps) {
    const styles = slideCardBodyStyles();
    const hasPresentationLink = slide.presentationName && slide.presentationUrl;

    return (
        <>
            <div className={styles.indexCol}>
                <span className={styles.indexText}>{indexLabel}</span>
            </div>
            <div className={styles.dateCol}>
                <span className={styles.dateText}>{dateLabel}</span>
            </div>
            <div className={styles.textCol}>
                <a href={slide.slideUrl} className={styles.titleLink} target={"_blank"} rel={"noopener noreferrer"}>
                    <span className={styles.titleText}>{slide.title}</span>
                </a>
                <div className={styles.linkRow}>
                    {hasPresentationLink ? (
                        <a
                            href={slide.presentationUrl}
                            target={"_blank"}
                            rel={"noopener noreferrer"}
                            className={styles.textLink}
                        >
                            {slide.presentationName}
                        </a>
                    ) : slide.presentationName ? (
                        <p className={styles.linkText}>{slide.presentationName}</p>
                    ) : null}
                </div>
            </div>
        </>
    );
}
