/** Single toggle to cleanly detach blog rendering from nikomaru-portfolio. */
export const BLOG_INTEGRATION_ENABLED = true;

export const BLOG_CDN_BASE_URL = "https://blog-content.nikomaru.workers.dev";

export const BLOG_RELATED_GRAPH_CONFIG = {
    limit: 5,
    minBlogCount: 3,
    maxSlideCount: 3,
} as const;
