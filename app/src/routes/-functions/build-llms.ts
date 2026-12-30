import { formatBlogDateIso } from "./blog";

const SITE_ORIGIN = "https://www.nikomaru.dev";

export interface LlmsSlideItem {
    id: string;
    title: string;
    presentationName?: string | null;
}

export interface LlmsBlogItem {
    slug: string;
    title: string;
    created: string | null;
}

export function buildLlmsTxt(input: {
    projectSlugs: readonly string[];
    slides: readonly LlmsSlideItem[];
    blogPosts: readonly LlmsBlogItem[];
}): string {
    const lines = [
        "# Nikomaru Portfolio",
        "",
        "> Portfolio of Nikomaru, a computer science student and software developer building web applications, Minecraft plugins, and design systems.",
        "",
        "## Pages",
        "",
        `- [Home](${SITE_ORIGIN}/)`,
        `- [Talks & Writing](${SITE_ORIGIN}/talks)`,
        `- [Projects](${SITE_ORIGIN}/projects)`,
        `- [About](${SITE_ORIGIN}/about)`,
        `- [Photos](${SITE_ORIGIN}/photos)`,
        "",
        "## Projects",
        "",
        ...input.projectSlugs.map((slug) => `- [${slug}](${SITE_ORIGIN}/projects/${encodeURIComponent(slug)})`),
        "",
        "## Talks",
        "",
        ...input.slides.map((slide) => {
            const event = slide.presentationName ? ` (${slide.presentationName})` : "";
            return `- [${slide.title}](${SITE_ORIGIN}/slide/${encodeURIComponent(slide.id)})${event}`;
        }),
        ...(input.blogPosts.length > 0
            ? [
                  "",
                  "## Blog",
                  "",
                  ...input.blogPosts.map((post) => {
                      const date = formatBlogDateIso(post.created);
                      const prefix = date ? `${date} — ` : "";
                      const slug = encodeURIComponent(post.slug);
                      return `- [${post.title || post.slug}](${SITE_ORIGIN}/blog/${slug}): ${prefix}Markdown: ${SITE_ORIGIN}/blog/${slug}.md`;
                  }),
              ]
            : []),
        "",
    ];
    return lines.join("\n");
}
