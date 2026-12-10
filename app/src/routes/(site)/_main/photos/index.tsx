import { createFileRoute } from "@tanstack/react-router";
import { sva } from "styled-system/css";
import { m } from "../../../../paraglide/messages";
import { getLocale } from "../../../../paraglide/runtime";
import { buildPageHead } from "../../../-functions/seo";
import { PhotoGallery } from "./-components/photo-gallery";
import { getPhotoEntries } from "./-functions/get-photo-entries";

const photoPageStyles = sva({
    slots: ["root", "container", "header", "headerEyebrow", "headerTitle", "headerDescription"],
    base: {
        root: {
            minH: { base: "calc(100dvh - 3.5rem)", md: "100dvh" },
            bg: "bg.canvas",
        },
        container: {
            maxW: "104rem",
            mx: "auto",
            px: { base: "4", md: "12" },
            py: { base: "6", md: "20" },
            display: "flex",
            flexDirection: "column",
            gap: "8",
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
    },
});

export const Route = createFileRoute("/(site)/_main/photos/")({
    loader: () => getPhotoEntries(),
    staleTime: 1000 * 60 * 5,
    head: () =>
        buildPageHead({
            path: "/photos",
            locale: getLocale(),
            title: `${m["photos.pageTitle"]()} | Nikomaru Portfolio`,
            description: m["photos.metaDescription"](),
        }),
    component: PhotoPage,
});

function PhotoPage() {
    const photos = Route.useLoaderData();
    const styles = photoPageStyles();

    return (
        <main className={styles.root}>
            <section className={styles.container}>
                <header className={styles.header}>
                    <h1 className={styles.headerTitle}>Photos</h1>
                </header>
                <PhotoGallery photos={photos} />
            </section>
        </main>
    );
}
