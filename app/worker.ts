import handler from "@tanstack/react-start/server-entry";
import { BLOG_INTEGRATION_ENABLED } from "./src/config/blog-integration";
import "./src/i18n/paraglide-setup";
import { paraglideMiddleware } from "./src/paraglide/server";
import { formatBlogPostMarkdown } from "./src/routes/-functions/blog";
import { loadBlogPostInternal } from "./src/routes/-functions/blog-server";

const BLOG_MARKDOWN_ROUTE = /^\/blog\/([^/]+)\.md$/;
const SLIDE_STATIC_ASSET_ROUTE = /^\/slide\/.+\.(?:avif|webp|png|jpe?g|gif|svg|ico|woff2?|css|js|json|pdf)$/i;

function shouldBypassParaglide(pathname: string): boolean {
    return pathname === "/llms.txt" || pathname === "/sitemap.xml" || SLIDE_STATIC_ASSET_ROUTE.test(pathname);
}

export default {
    async fetch(request: Request, env: Record<string, unknown>, ctx: ExecutionContext) {
        void ctx;
        const { pathname } = new URL(request.url);
        const markdownMatch = request.method === "GET" ? BLOG_MARKDOWN_ROUTE.exec(pathname) : null;
        if (markdownMatch) {
            if (!BLOG_INTEGRATION_ENABLED) {
                return new Response("Not Found", { status: 404 });
            }
            let slug: string;
            try {
                slug = decodeURIComponent(markdownMatch[1] ?? "");
            } catch {
                return new Response("Bad Request", { status: 400 });
            }
            const post = await loadBlogPostInternal(slug);
            if (!post) {
                return new Response("Not Found", { status: 404 });
            }
            return new Response(formatBlogPostMarkdown(post), {
                headers: {
                    "Content-Type": "text/markdown; charset=utf-8",
                    "Cache-Control": "public, max-age=300",
                },
            });
        }
        if (shouldBypassParaglide(pathname)) {
            return handler.fetch(request, { context: env });
        }
        return paraglideMiddleware(request, () => handler.fetch(request, { context: env }));
    },
};
