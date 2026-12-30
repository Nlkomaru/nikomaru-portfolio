import { parse as parseYaml } from "yaml";
import { BLOG_CDN_BASE_URL } from "@/config/blog-integration";

export { BLOG_CDN_BASE_URL };
export const BLOG_CANONICAL_ORIGIN = "https://www.nikomaru.dev";

export interface EmbeddingsPayload {
    model: string;
    encoding: "int8-base64";
    dim: number;
    items: Record<string, string>;
}

const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const ADMONITION_LABELS: Record<string, string> = {
    note: "メモ",
    tip: "ヒント",
    info: "情報",
    caution: "注意",
    danger: "警告",
};

export interface BlogPostSummary {
    uuid: string;
    slug: string;
    title: string;
    created: string | null;
    updated: string | null;
    thumbnailUrl: string | null;
}

export interface BlogReference {
    id: string;
    title: string;
    authors: string;
    venue: string;
    year: string;
    url: string;
}

export interface BlogRelatedPost {
    uuid: string;
    slug: string;
    title: string;
}

export interface BlogPostDetail {
    uuid: string;
    slug: string;
    title: string;
    description: string;
    excerpt: string;
    created: string | null;
    updated: string | null;
    rawBody: string;
    body: string;
    thumbnailUrl: string | null;
    references: BlogReference[];
    related: BlogRelatedPost[];
    bibtex: string;
}

export function blogCanonicalUrl(slug: string): string {
    return `${BLOG_CANONICAL_ORIGIN}/blog/${encodeURIComponent(slug)}`;
}

export function blogAssetImageUrl(articleId: string, imageId: string): string {
    return `${BLOG_CDN_BASE_URL}/article/${encodeURIComponent(articleId)}/assets/${encodeURIComponent(imageId)}.avif`;
}

function isDateOnly(value: unknown): value is string {
    if (typeof value !== "string") return false;
    const match = DATE_ONLY_REGEX.exec(value);
    if (!match) return false;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const check = new Date(Date.UTC(year, month - 1, day));
    return check.getUTCFullYear() === year && check.getUTCMonth() === month - 1 && check.getUTCDate() === day;
}

/** frontmatter の `option.date` が有効な暦日であれば優先し、無ければ `created` を返す。 */
export function resolveBlogDate(post: { created?: string | null; option?: Record<string, unknown> }): string | null {
    const override = post.option?.date;
    if (isDateOnly(override)) return override;
    return post.created ?? null;
}

/** 記事日付を比較可能な UTC ISO 文字列に正規化する。 */
export function blogDateSortKey(isoOrDate: string | null): string {
    if (!isoOrDate) return "";
    if (isDateOnly(isoOrDate)) return new Date(`${isoOrDate}T00:00:00+09:00`).toISOString();
    const date = new Date(isoOrDate);
    return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

/** 記事日付を JST の `YYYY-MM-DD` 文字列に整形する。 */
export function formatBlogDateIso(isoOrDate: string | null): string | null {
    if (!isoOrDate) return null;
    if (isDateOnly(isoOrDate)) return isoOrDate;
    const date = new Date(isoOrDate);
    if (Number.isNaN(date.getTime())) return null;
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Tokyo",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(date);
}

/** 記事日付をロケールに応じた表示文字列へ整形する。 */
export function formatBlogDateDisplay(isoOrDate: string | null, locale: "en" | "ja"): string | null {
    const dateOnly = formatBlogDateIso(isoOrDate);
    if (!dateOnly) return null;
    const [y, m, d] = dateOnly.split("-").map(Number);
    if (!y || !m || !d) return dateOnly;
    return locale === "ja" ? `${y}/${m}/${d}` : `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** MDX の YAML frontmatter を分離して返す。 */
export function parseMdxFrontmatter(source: string): { frontmatter: Record<string, unknown>; body: string } {
    const normalized = source.replace(/\r\n/g, "\n");
    if (!normalized.startsWith("---\n")) {
        return { frontmatter: {}, body: normalized };
    }
    const end = normalized.indexOf("\n---\n", 4);
    if (end < 0) {
        return { frontmatter: {}, body: normalized };
    }
    const raw = normalized.slice(4, end);
    const body = normalized.slice(end + 5);
    try {
        const parsed = parseYaml(raw);
        return {
            frontmatter: typeof parsed === "object" && parsed !== null ? (parsed as Record<string, unknown>) : {},
            body,
        };
    } catch {
        return { frontmatter: {}, body };
    }
}

function readAttr(attrs: string, name: string): string | null {
    const match = new RegExp(`\\b${name}=(?:"([^"]*)"|'([^']*)')`).exec(attrs);
    return match ? (match[1] ?? match[2] ?? null) : null;
}

/**
 * hagaki 固有の MDX タグ・ディレクティブを標準 Markdown に変換する。
 * `<Image>` → `![](...)`、`<Cite>` → `[n](#ref-id)`、`:::note` → 引用ブロック。
 */
export function preprocessBlogMarkdown(
    markdown: string,
    articleId: string,
    cdnBaseUrl = BLOG_CDN_BASE_URL,
): { markdown: string; citedIds: string[] } {
    const citedIds: string[] = [];

    // 1. コードブロックを一時退避して、内部の `<Image>` や `<Cite>` を変換しないようにする。
    const codeBlocks: string[] = [];
    let out = markdown.replace(/```[\s\S]*?```|~~~[\s\S]*?~~~|`[^`\n]*`/g, (match) => {
        const token = `\uE000CODE_${codeBlocks.length}\uE001`;
        codeBlocks.push(match);
        return token;
    });

    // 2. `<Image ... />` を標準 Markdown 画像へ変換（hagaki は `imageId` 属性を使う）
    out = out.replace(/<Image\b([^>]*?)\/>/g, (_match, attrs: string) => {
        const id = readAttr(attrs, "imageId") ?? readAttr(attrs, "id");
        if (!id) return "";
        const alt = readAttr(attrs, "alt") ?? "";
        const url = `${cdnBaseUrl.replace(/\/$/, "")}/article/${encodeURIComponent(articleId)}/assets/${encodeURIComponent(id)}.avif`;
        return `![${alt}](${url})`;
    });

    // 3. `<Cite id="..." />` を初出順の番号リンクへ変換
    out = out.replace(/<Cite\b([^>]*?)\/>/g, (_match, attrs: string) => {
        const id = readAttr(attrs, "id");
        if (!id) return "";
        let index = citedIds.indexOf(id);
        if (index < 0) {
            index = citedIds.length;
            citedIds.push(id);
        }
        return `[${index + 1}](#ref-${encodeURIComponent(id)})`;
    });

    // 4. `:::note ... :::` などのディレクティブを引用ブロックへ変換
    out = out.replace(/^:::(\w+)[^\n]*\n([\s\S]*?)\n:::[ \t]*$/gm, (_match, kind: string, content: string) => {
        const label = ADMONITION_LABELS[kind.toLowerCase()] ?? kind;
        const quotedLines = content.split("\n").map((line) => (line.trim() ? `> ${line}` : ">"));
        return `> **${label}**\n>\n${quotedLines.join("\n")}`;
    });

    // 5. 退避したコードブロックを復元
    out = out.replace(/\uE000CODE_(\d+)\uE001/g, (_match, index: string) => codeBlocks[Number(index)] ?? "");

    return { markdown: out, citedIds };
}

/** Markdown / MDX 本文から検索結果や OGP 向けの抜粋を作る。 */
export function extractBlogExcerpt(markdown: string, maxLength = 140): string {
    const cleaned = markdown
        .replace(/```[\s\S]*?```/g, " ")
        .replace(/~~~[\s\S]*?~~~/g, " ")
        .replace(/<Image\b[^>]*\/>/g, " ")
        .replace(/<Cite\b[^>]*\/>/g, " ")
        .replace(/^:::.*$/gm, " ")
        .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
        .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
        .replace(/`([^`]+)`/g, "$1")
        .replace(/^#{1,6}\s+/gm, "")
        .replace(/[*_~>]/g, "")
        .replace(/\s+/g, " ")
        .trim();
    if (cleaned.length <= maxLength) return cleaned;
    return `${cleaned.slice(0, maxLength - 1).trimEnd()}…`;
}

function readBibField(bibtex: string, field: string): string {
    const re = new RegExp(`\\b${field}\\s*=\\s*(?:\\{([^}]*)\\}|"([^"]*)"|([^,\\n}]+))`, "i");
    const match = re.exec(bibtex);
    return (match?.[1] ?? match?.[2] ?? match?.[3] ?? "").replace(/\s+/g, " ").trim();
}

/** BibTeX エントリから表示用の書誌情報を抽出する。 */
export function parseBibtexSummary(id: string, bibtex: string): BlogReference {
    const title = readBibField(bibtex, "title") || id;
    const authors = readBibField(bibtex, "author");
    const venue =
        readBibField(bibtex, "journal") || readBibField(bibtex, "booktitle") || readBibField(bibtex, "howpublished");
    const year = readBibField(bibtex, "year");
    const url = readBibField(bibtex, "url");
    return { id, title, authors, venue, year, url };
}

const BIBTEX_MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");

/** LaTeX で特別な意味を持つ文字を、そのまま印字される形にする。 */
function escapeLatex(text: string): string {
    const commands: Record<string, string> = {
        "\\": "\\textbackslash{}",
        "~": "\\textasciitilde{}",
        "^": "\\textasciicircum{}",
    };
    return text.replace(/[\\~^{}%&#$_]/g, (char) => commands[char] ?? `\\${char}`);
}

/** 記事の引用用 BibTeX (`@misc`) を生成する。引用キー以外は blog.nikomaru.dev と同じ書式。 */
export function toBlogBibtex(post: { slug: string; title: string; created: string | null }): string {
    const [year, month] = formatBlogDateIso(post.created)?.split("-") ?? [];
    const fields = [
        "author = {Nikomaru}",
        `title = {${escapeLatex(post.title || post.slug)}}`,
        ...(year ? [`year = {${year}}`, `month = ${BIBTEX_MONTHS[Number(month) - 1]}`] : []),
        `url = {${blogCanonicalUrl(post.slug)}}`,
    ];
    // 引用キーに使えない文字（パーセントエンコードの % など）は落とす。
    const key = `nikomaru_${post.slug.replace(/[^0-9A-Za-z-]/g, "")}`;
    return `@misc{${key},\n${fields.map((field) => `  ${field},\n`).join("")}}`;
}

/** 記事詳細を LLM・ツール向けの標準 Markdown 文字列に整形する。 */
export function formatBlogPostMarkdown(
    post: Pick<BlogPostDetail, "title" | "slug" | "created" | "rawBody" | "references">,
): string {
    const lines = [`# ${post.title || post.slug}`, ""];
    const date = formatBlogDateIso(post.created);
    if (date) lines.push(`Published: ${date}`);
    lines.push(`Canonical: ${blogCanonicalUrl(post.slug)}`, "", post.rawBody.trim());
    if (post.references.length > 0) {
        lines.push("", "## References", "");
        post.references.forEach((ref, i) => {
            const parts = [
                ref.authors ? `${ref.authors.replace(/\.$/, "")}.` : "",
                ref.url ? `[${ref.title}](${ref.url})` : ref.title,
                [ref.venue, ref.year].filter(Boolean).join(", "),
            ].filter(Boolean);
            lines.push(`[${i + 1}] ${parts.join(" ")}`);
        });
    }
    return `${lines.join("\n")}\n`;
}
