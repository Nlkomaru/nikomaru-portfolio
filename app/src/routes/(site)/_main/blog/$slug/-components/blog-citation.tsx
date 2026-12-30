import { useEffect, useState } from "react";
import { sva } from "styled-system/css";
import { m } from "@/paraglide/messages";

const blogCitationStyles = sva({
    slots: ["root", "header", "heading", "copyButton", "pre"],
    base: {
        root: {
            display: "flex",
            flexDirection: "column",
            gap: "3",
        },
        header: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
        },
        heading: {
            fontSize: "sm",
            fontWeight: "semibold",
            color: "fg.muted",
        },
        copyButton: {
            appearance: "none",
            borderWidth: "1px",
            borderColor: "border.default",
            bg: "bg.canvas",
            color: "fg.muted",
            borderRadius: "full",
            px: "3",
            py: "1",
            fontSize: "xs",
            cursor: "pointer",
            transition: "color 0.15s ease, border-color 0.15s ease, background-color 0.15s ease",
            _hover: {
                color: "fg.subtle",
                bg: "bg.subtle",
                borderColor: "border.emphasized",
            },
            _focusVisible: {
                outline: "2px solid",
                outlineColor: "colorPalette.focusRing",
                outlineOffset: "2px",
            },
        },
        pre: {
            overflowX: "auto",
            bg: "bg.subtle",
            borderWidth: "1px",
            borderColor: "border.default",
            borderRadius: "lg",
            p: "4",
            fontFamily: "mono",
            fontSize: "xs",
            lineHeight: "1.65",
            color: "fg",
        },
    },
});

export default function BlogCitation({ bibtex }: { bibtex: string }) {
    const styles = blogCitationStyles();
    const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

    useEffect(() => {
        if (state === "idle") return;
        const timer = setTimeout(() => setState("idle"), 2000);
        return () => clearTimeout(timer);
    }, [state]);

    async function handleCopy() {
        try {
            await navigator.clipboard.writeText(bibtex);
            setState("copied");
        } catch {
            setState("failed");
        }
    }

    const label =
        state === "copied" ? m["blog.copied"]() : state === "failed" ? m["blog.copyFailed"]() : m["blog.copy"]();

    return (
        <section aria-labelledby="blog-citation-heading" className={styles.root}>
            <div className={styles.header}>
                <h2 id="blog-citation-heading" className={styles.heading}>
                    {m["blog.citationHeading"]()}
                </h2>
                <button type="button" className={styles.copyButton} onClick={handleCopy}>
                    <span aria-live="polite">{label}</span>
                </button>
            </div>
            <pre className={styles.pre}>
                <code>{bibtex}</code>
            </pre>
        </section>
    );
}
