import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { sva } from "styled-system/css";
import { BLOG_INTEGRATION_ENABLED } from "@/config/blog-integration";
import { m } from "../../../../../paraglide/messages";
import { getLocale } from "../../../../../paraglide/runtime";
import { blogCanonicalUrl, formatBlogDateDisplay } from "@/routes/-functions/blog";
import { getBlogEmbeddings, getBlogPost, getBlogPosts } from "@/routes/-functions/blog-server";
import { buildPageHead, SITE_ORIGIN } from "../../../../-functions/seo";
import { getSlideEmbeddings, getSlides } from "../../talks/-functions/get-slides";
import { findUnifiedRelatedItems, type UnifiedRelatedItem } from "../../talks/-functions/talks-graph";
import BlogCitation from "./-components/blog-citation";
import BlogMarkdown from "./-components/blog-markdown";

const blogDetailStyles = sva({
    slots: [
        "root",
        "container",
        "backLink",
        "header",
        "title",
        "date",
        "section",
        "sectionHeading",
        "referenceList",
        "referenceItem",
        "referenceIndex",
        "referenceLink",
        "relatedList",
        "relatedLink",
        "divider",
    ],
    base: {
        root: {
            minH: { base: "calc(100dvh - 3.5rem)", md: "100dvh" },
            bg: "bg.canvas",
        },
        container: {
            maxW: "48rem",
            mx: "auto",
            px: { base: "5", md: "8" },
            py: { base: "10", md: "16" },
            display: "flex",
            flexDirection: "column",
            gap: "12",
        },
        backLink: {
            display: "inline-flex",
            alignItems: "center",
            gap: "2",
            width: "fit-content",
            color: "fg.muted",
            fontSize: "sm",
            transition: "color 0.15s ease",
            _hover: {
                color: "fg.subtle",
            },
            _focusVisible: {
                outline: "2px solid",
                outlineColor: "colorPalette.focusRing",
                outlineOffset: "2px",
                borderRadius: "xs",
            },
        },
        header: {
            display: "flex",
            flexDirection: "column",
            gap: "3",
        },
        title: {
            fontFamily: "heading",
            fontSize: { base: "1.6rem", md: "2rem" },
            fontWeight: "semibold",
            lineHeight: "1.35",
            color: "fg.subtle",
        },
        date: {
            fontFamily: "mono",
            fontSize: "sm",
            color: "fg.muted",
            fontVariantNumeric: "tabular-nums",
        },
        divider: {
            borderTopWidth: "1px",
            borderColor: "border.muted",
        },
        section: {
            display: "flex",
            flexDirection: "column",
            gap: "3",
        },
        sectionHeading: {
            fontSize: "sm",
            fontWeight: "semibold",
            color: "fg.muted",
        },
        referenceList: {
            display: "flex",
            flexDirection: "column",
            gap: "2",
            fontSize: "sm",
            lineHeight: "1.65",
        },
        referenceItem: {
            display: "flex",
            gap: "2",
            scrollMarginTop: "2rem",
            _target: {
                bg: "bg.subtle",
                borderRadius: "md",
                px: "2",
                py: "1",
            },
        },
        referenceIndex: {
            w: "8",
            flexShrink: 0,
            color: "fg.muted",
            fontFamily: "mono",
            fontVariantNumeric: "tabular-nums",
        },
        referenceLink: {
            textDecoration: "none",
            paddingBottom: "2px",
            backgroundImage:
                "linear-gradient({colors.red.600}, {colors.red.600}), linear-gradient({colors.gray.300}, {colors.gray.300})",
            backgroundRepeat: "no-repeat",
            backgroundPosition: "0 100%, 0 100%",
            backgroundSize: "0% 2px, 100% 2px",
            transition: "background-size 0.3s ease",
            _dark: {
                backgroundImage:
                    "linear-gradient({colors.red.500}, {colors.red.500}), linear-gradient({colors.gray.700}, {colors.gray.700})",
            },
            _hover: {
                backgroundSize: "100% 2px, 100% 2px",
            },
        },
        relatedList: {
            display: "flex",
            flexDirection: "column",
            gap: "2.5",
        },
        relatedLink: {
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
        },
    },
});

export const Route = createFileRoute("/(site)/_main/blog/$slug/")({
    loader: async ({ params }) => {
        if (!BLOG_INTEGRATION_ENABLED) {
            throw notFound();
        }
        const [post, slides, blogPosts, slideEmbeddings, blogEmbeddings] = await Promise.all([
            getBlogPost({ data: params.slug }),
            getSlides(),
            getBlogPosts(),
            getSlideEmbeddings(),
            getBlogEmbeddings(),
        ]);
        if (!post) {
            throw notFound();
        }
        const publicSlides = slides.filter((slide) => slide.type === "public");
        const unifiedRelated = findUnifiedRelatedItems({
            targetKey: `blog:${post.uuid}`,
            slides: publicSlides,
            blogPosts,
            slideEmbeddings,
            blogEmbeddings,
            limit: 5,
        });
        const relatedItems: UnifiedRelatedItem[] =
            unifiedRelated.length > 0
                ? unifiedRelated
                : post.related.map((item) => ({
                      kind: "blog" as const,
                      key: `blog:${item.uuid}`,
                      idOrSlug: item.slug,
                      title: item.title,
                      score: 0,
                  }));
        return { ...post, relatedItems };
    },
    headers: () => ({
        "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=3600",
    }),
    head: ({ loaderData }) => {
        if (!loaderData) return {};
        const canonical = blogCanonicalUrl(loaderData.slug);
        const seo = buildPageHead({
            path: `/blog/${encodeURIComponent(loaderData.slug)}`,
            locale: getLocale(),
            title: `${loaderData.title} | Nikomaru Portfolio`,
            ogTitle: loaderData.title,
            description: loaderData.excerpt || loaderData.title,
            ogType: "article",
            ogImage: loaderData.thumbnailUrl ?? undefined,
            jsonLd: {
                "@context": "https://schema.org",
                "@type": "BlogPosting",
                headline: loaderData.title,
                description: loaderData.excerpt || loaderData.title,
                url: canonical,
                mainEntityOfPage: canonical,
                inLanguage: "ja",
                author: {
                    "@type": "Person",
                    name: "Nikomaru",
                    url: SITE_ORIGIN,
                },
                publisher: {
                    "@type": "Person",
                    name: "Nikomaru",
                    url: SITE_ORIGIN,
                },
                ...(loaderData.created ? { datePublished: loaderData.created } : {}),
                ...(loaderData.updated ? { dateModified: loaderData.updated } : {}),
                ...(loaderData.thumbnailUrl ? { image: loaderData.thumbnailUrl } : {}),
            },
        });
        return {
            ...seo,
            meta: seo.meta.map((item) =>
                "property" in item && item.property === "og:url" ? { ...item, content: canonical } : item,
            ),
            links: seo.links.map((link) => (link.rel === "canonical" ? { ...link, href: canonical } : link)),
        };
    },
    component: BlogPostPage,
});

function BlogPostPage() {
    const post = Route.useLoaderData();
    const locale = getLocale();
    const styles = blogDetailStyles();
    const formattedDate = formatBlogDateDisplay(post.created, locale);

    return (
        <div className={styles.root}>
            <article className={styles.container}>
                <Link to="/talks" className={styles.backLink}>
                    <ArrowLeft size={16} aria-hidden="true" />
                    <span>{m["blog.backToArchive"]()}</span>
                </Link>

                <header className={styles.header}>
                    <h1 className={styles.title}>{post.title || post.slug}</h1>
                    {formattedDate ? (
                        <time className={styles.date} dateTime={post.created ?? undefined}>
                            {formattedDate}
                        </time>
                    ) : null}
                </header>

                <BlogMarkdown markdown={post.body} />

                {post.references.length > 0 ? (
                    <section aria-labelledby="blog-references-heading" className={styles.section}>
                        <h2 id="blog-references-heading" className={styles.sectionHeading}>
                            {m["blog.referencesHeading"]()}
                        </h2>
                        <ol className={styles.referenceList}>
                            {post.references.map((ref, idx) => (
                                <li key={ref.id} id={`ref-${ref.id}`} className={styles.referenceItem}>
                                    <span className={styles.referenceIndex}>[{idx + 1}]</span>
                                    <span>
                                        {ref.authors ? `${ref.authors.replace(/\.$/, "")}. ` : ""}
                                        {ref.url ? (
                                            <a
                                                href={ref.url}
                                                className={styles.referenceLink}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                            >
                                                {ref.title}
                                            </a>
                                        ) : (
                                            ref.title
                                        )}
                                        {ref.venue || ref.year
                                            ? `. ${[ref.venue, ref.year].filter(Boolean).join(", ")}`
                                            : ""}
                                    </span>
                                </li>
                            ))}
                        </ol>
                    </section>
                ) : null}

                {post.relatedItems.length > 0 ? (
                    <section aria-labelledby="blog-related-heading" className={styles.section}>
                        <h2 id="blog-related-heading" className={styles.sectionHeading}>
                            {m["blog.relatedHeading"]()}
                        </h2>
                        <ul className={styles.relatedList}>
                            {post.relatedItems.map((item) => (
                                <li key={item.key}>
                                    {item.kind === "slide" ? (
                                        <Link
                                            to="/slide/$"
                                            params={{ _splat: item.idOrSlug }}
                                            className={styles.relatedLink}
                                        >
                                            <span
                                                aria-hidden="true"
                                                style={{
                                                    display: "inline-block",
                                                    width: 8,
                                                    height: 8,
                                                    borderRadius: 1,
                                                    border: "1.5px solid currentColor",
                                                    flexShrink: 0,
                                                }}
                                            />
                                            <span>{item.title || item.idOrSlug}</span>
                                        </Link>
                                    ) : (
                                        <Link
                                            to="/blog/$slug"
                                            params={{ slug: item.idOrSlug }}
                                            className={styles.relatedLink}
                                        >
                                            <span
                                                aria-hidden="true"
                                                style={{
                                                    display: "inline-block",
                                                    width: 8,
                                                    height: 8,
                                                    borderRadius: 9999,
                                                    border: "1.5px solid currentColor",
                                                    flexShrink: 0,
                                                }}
                                            />
                                            <span>{item.title || item.idOrSlug}</span>
                                        </Link>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </section>
                ) : null}

                <div className={styles.divider} />
                <BlogCitation bibtex={post.bibtex} />
            </article>
        </div>
    );
}
