import { createFileRoute } from "@tanstack/react-router";
import { getBlogPosts } from "./-functions/blog-server";
import { buildSitemap } from "./-functions/build-sitemap";
import { projectSlugs } from "./(site)/_main/projects/-content/project-slugs";
import { getSlides } from "./(site)/_main/talks/-functions/get-slides";

export const Route = createFileRoute("/sitemap.xml")({
    server: {
        handlers: {
            GET: async () => {
                // Expose the same public projects, slides, and blog posts as the archive pages.
                const [slides, blogPosts] = await Promise.all([getSlides(), getBlogPosts()]);
                const publicSlides = slides.filter((slide) => slide.type === "public");
                const sitemap = buildSitemap(
                    projectSlugs,
                    publicSlides.map((slide) => slide.id),
                    blogPosts.map((post) => post.slug),
                );

                return new Response(sitemap, {
                    headers: {
                        "Content-Type": "application/xml; charset=utf-8",
                        "Cache-Control": "public, max-age=300",
                    },
                });
            },
        },
    },
});
