/** Single toggle to cleanly detach blog rendering from nikomaru-portfolio. */
export const BLOG_INTEGRATION_ENABLED = true;

export const BLOG_CDN_BASE_URL = "https://blog-content.nikomaru.workers.dev";

export const TALKS_GRAPH_CONFIG = {
    maxTotalNodes: 18,
    minBlogCount: 6,
    maxSlideCount: 10,
} as const;
