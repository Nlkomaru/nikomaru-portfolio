import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { sva } from "styled-system/css";
import ImagePreview from "@/components/image-preview";
import { remarkBlogDirectives } from "../-functions/remark-blog-directives";

const blogMarkdownStyles = sva({
    slots: [
        "root",
        "heading2",
        "heading3",
        "heading4",
        "paragraph",
        "link",
        "cite",
        "list",
        "orderedList",
        "listItem",
        "blockquote",
        "aligned",
        "admonition",
        "inlineCode",
        "pre",
        "horizontalRule",
        "tableWrapper",
        "table",
        "tableHead",
        "tableCell",
        "imageWrap",
    ],
    base: {
        root: {
            display: "flex",
            flexDirection: "column",
            gap: "5",
            fontFamily: "body",
            fontSize: { base: "1rem", md: "1.0625rem" },
            lineHeight: "1.85",
            color: "fg",
        },
        heading2: {
            fontFamily: "heading",
            fontSize: { base: "1.35rem", md: "1.55rem" },
            fontWeight: "600",
            lineHeight: "1.35",
            color: "fg.subtle",
            mt: "6",
        },
        heading3: {
            fontFamily: "heading",
            fontSize: { base: "1.15rem", md: "1.25rem" },
            fontWeight: "600",
            lineHeight: "1.4",
            color: "fg.subtle",
            mt: "4",
        },
        heading4: {
            fontFamily: "heading",
            fontSize: "1.05rem",
            fontWeight: "600",
            lineHeight: "1.4",
            color: "fg.subtle",
            mt: "3",
        },
        paragraph: {
            overflowWrap: "break-word",
        },
        link: {
            color: "fg.subtle",
            textDecoration: "none",
            paddingBottom: "2px",
            backgroundImage:
                "linear-gradient({colors.red.600}, {colors.red.600}), linear-gradient({colors.gray.300}, {colors.gray.300})",
            backgroundRepeat: "no-repeat",
            backgroundPosition: "0 100%, 0 100%",
            backgroundSize: "0% 2px, 100% 2px",
            boxDecorationBreak: "clone",
            transition: "background-size 0.3s ease, color 0.15s ease",
            _dark: {
                backgroundImage:
                    "linear-gradient({colors.red.500}, {colors.red.500}), linear-gradient({colors.gray.700}, {colors.gray.700})",
            },
            _hover: {
                backgroundSize: "100% 2px, 100% 2px",
            },
            _focusVisible: {
                outline: "2px solid",
                outlineColor: "colorPalette.focusRing",
                outlineOffset: "2px",
                borderRadius: "xs",
                backgroundSize: "100% 2px, 100% 2px",
            },
        },
        cite: {
            color: "fg.muted",
            fontSize: "0.85em",
            textDecoration: "none",
            fontVariantNumeric: "tabular-nums",
            _hover: {
                color: "colorPalette.fg",
            },
        },
        list: {
            display: "flex",
            flexDirection: "column",
            gap: "2",
            pl: "6",
            listStyleType: "disc",
        },
        orderedList: {
            display: "flex",
            flexDirection: "column",
            gap: "2",
            pl: "6",
            listStyleType: "decimal",
        },
        listItem: {
            pl: "1",
        },
        blockquote: {
            position: "relative",
            display: "flex",
            flexDirection: "column",
            gap: "1em",
            px: "5",
            py: "2",
            fontSize: "0.9em",
            lineHeight: "1.75",
            whiteSpace: "pre-line",
            color: "fg.muted",
            // 囲みやコードと見分けられるよう、背景ではなく左上と右下のかぎ括弧で示す。
            "&::before, &::after": {
                content: '""',
                position: "absolute",
                boxSize: "3.5",
                borderColor: "gray.400",
                pointerEvents: "none",
                _dark: { borderColor: "gray.600" },
            },
            _before: { top: "0", left: "0", borderTopWidth: "2px", borderLeftWidth: "2px" },
            _after: { bottom: "0", right: "0", borderBottomWidth: "2px", borderRightWidth: "2px" },
        },
        aligned: {
            display: "flex",
            flexDirection: "column",
            gap: "1em",
            whiteSpace: "pre-line",
            "&[data-align=center]": { textAlign: "center" },
            "&[data-align=right]": { textAlign: "right" },
        },
        admonition: {
            borderLeftWidth: "3px",
            borderColor: "border.default",
            bg: "bg.subtle",
            borderRadius: "md",
            px: "5",
            py: "4",
            color: "fg.muted",
            display: "flex",
            flexDirection: "column",
            gap: "2",
        },
        inlineCode: {
            fontFamily: "mono",
            fontSize: "0.88em",
            bg: "bg.subtle",
            px: "1.5",
            py: "0.5",
            borderRadius: "sm",
            borderWidth: "1px",
            borderColor: "border.muted",
        },
        pre: {
            overflowX: "auto",
            bg: "bg.subtle",
            borderWidth: "1px",
            borderColor: "border.default",
            borderRadius: "lg",
            p: "4",
            fontFamily: "mono",
            fontSize: "0.875rem",
            lineHeight: "1.65",
            "& code": {
                bg: "transparent",
                border: "none",
                p: 0,
            },
        },
        horizontalRule: {
            my: "4",
            borderColor: "border.default",
        },
        tableWrapper: {
            overflowX: "auto",
        },
        table: {
            w: "full",
            borderCollapse: "collapse",
            fontSize: "0.9375rem",
        },
        tableHead: {
            fontWeight: "600",
            bg: "bg.subtle",
        },
        tableCell: {
            borderWidth: "1px",
            borderColor: "border.default",
            px: "4",
            py: "2.5",
            textAlign: "left",
        },
        imageWrap: {
            my: "2",
        },
    },
});

export default function BlogMarkdown({ markdown }: { markdown: string }) {
    const styles = blogMarkdownStyles();

    return (
        <div className={styles.root}>
            <Markdown
                remarkPlugins={[remarkGfm, remarkBlogDirectives]}
                components={{
                    h1: ({ children }) => <h2 className={styles.heading2}>{children}</h2>,
                    h2: ({ children }) => <h2 className={styles.heading2}>{children}</h2>,
                    h3: ({ children }) => <h3 className={styles.heading3}>{children}</h3>,
                    h4: ({ children }) => <h4 className={styles.heading4}>{children}</h4>,
                    // 画像は div で描くため、p に入れると不正な HTML になりハイドレーションが失敗する。
                    p: ({ children, node }) => {
                        const hasImage = node?.children.some(
                            (child) => child.type === "element" && child.tagName === "img",
                        );
                        const Tag = hasImage ? "div" : "p";
                        return <Tag className={styles.paragraph}>{children}</Tag>;
                    },
                    a: ({ children, href }) => {
                        if (href?.startsWith("#ref-")) {
                            return (
                                <a href={href} className={styles.cite}>
                                    [{children}]
                                </a>
                            );
                        }
                        const external = Boolean(href?.startsWith("http"));
                        return (
                            <a
                                href={href}
                                className={styles.link}
                                target={external ? "_blank" : undefined}
                                rel={external ? "noopener noreferrer" : undefined}
                            >
                                {children}
                            </a>
                        );
                    },
                    ul: ({ children }) => <ul className={styles.list}>{children}</ul>,
                    ol: ({ children }) => <ol className={styles.orderedList}>{children}</ol>,
                    li: ({ children }) => <li className={styles.listItem}>{children}</li>,
                    img: ({ alt, src }) => (
                        <div className={styles.imageWrap}>
                            <ImagePreview src={src} alt={alt ?? ""} loading="lazy" decoding="async" />
                        </div>
                    ),
                    blockquote: ({ children }) => <blockquote className={styles.blockquote}>{children}</blockquote>,
                    // 揃えと囲みは remarkBlogDirectives が作る。ほかの div と aside は本文に現れない。
                    div: ({ children, node }) => (
                        <div className={styles.aligned} data-align={node?.properties.dataAlign}>
                            {children}
                        </div>
                    ),
                    aside: ({ children }) => <aside className={styles.admonition}>{children}</aside>,
                    code: ({ children, className }) => {
                        const isBlock = Boolean(className?.includes("language-"));
                        if (isBlock) {
                            return <code className={className}>{children}</code>;
                        }
                        return <code className={styles.inlineCode}>{children}</code>;
                    },
                    pre: ({ children }) => <pre className={styles.pre}>{children}</pre>,
                    hr: () => <hr className={styles.horizontalRule} />,
                    table: ({ children }) => (
                        <div className={styles.tableWrapper}>
                            <table className={styles.table}>{children}</table>
                        </div>
                    ),
                    th: ({ children }) => <th className={`${styles.tableHead} ${styles.tableCell}`}>{children}</th>,
                    td: ({ children }) => <td className={styles.tableCell}>{children}</td>,
                }}
            >
                {markdown}
            </Markdown>
        </div>
    );
}
