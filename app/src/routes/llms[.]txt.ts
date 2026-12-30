import { createFileRoute } from "@tanstack/react-router";
import { getBlogPosts } from "./-functions/blog-server";
import { buildLlmsTxt } from "./-functions/build-llms";
import { projectSlugs } from "./(site)/_main/projects/-content/project-slugs";
import { getSlides } from "./(site)/_main/talks/-functions/get-slides";

export const Route = createFileRoute("/llms.txt")({
    server: {
        handlers: {
            GET: async () => {
                const [slides, blogPosts] = await Promise.all([getSlides(), getBlogPosts()]);
                const publicSlides = slides.filter((slide) => slide.type === "public");
                const text = buildLlmsTxt({
                    projectSlugs,
                    slides: publicSlides,
                    blogPosts,
                });

                return new Response(text, {
                    headers: {
                        "Content-Type": "text/plain; charset=utf-8",
                        "Cache-Control": "public, max-age=300",
                    },
                });
            },
        },
    },
});
