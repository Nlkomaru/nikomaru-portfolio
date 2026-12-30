import { describe, expect, it } from "vitest";
import {
    blogDateSortKey,
    extractBlogExcerpt,
    formatBlogPostMarkdown,
    parseMdxFrontmatter,
    preprocessBlogMarkdown,
    resolveBlogDate,
    toBlogBibtex,
} from "./blog";
import { parseBibtexSummary } from "./blog-bibliography";

describe("blog helpers", () => {
    it("resolves option.date over created and sorts accurately", () => {
        expect(resolveBlogDate({ created: "2026-12-10T00:00:00.000Z", option: { date: "2026-02-22" } })).toBe(
            "2026-02-22",
        );
        expect(resolveBlogDate({ created: "2026-12-10T00:00:00.000Z", option: { date: "invalid" } })).toBe(
            "2026-12-10T00:00:00.000Z",
        );

        const dates = ["2025-12-07", "2026-02-22", "2026-01-18"];
        const sorted = [...dates].sort((a, b) => blogDateSortKey(b).localeCompare(blogDateSortKey(a)));
        expect(sorted).toEqual(["2026-02-22", "2026-01-18", "2025-12-07"]);
    });

    it("parses YAML frontmatter from MDX", () => {
        const mdx = `---\ntitle: テスト\nslug: test\noption:\n  date: '2026-02-22'\n---\n本文です。`;
        const { frontmatter, body } = parseMdxFrontmatter(mdx);
        expect(frontmatter.title).toBe("テスト");
        expect((frontmatter.option as { date?: string }).date).toBe("2026-02-22");
        expect(body).toBe("本文です。");
    });

    it("converts Image, Cite, and admonition directives while keeping code blocks untouched", () => {
        const source = [
            '<Image imageId="img0" alt="写真" />',
            '<Image id="img1" alt="カメラ" />',
            '参考<Cite id="refA" />と<Cite id="refB" />、再引用<Cite id="refA" />。',
            ":::note\nメモ内容\n:::",
            '```md\n<Image id="raw" />\n<Cite id="raw" />\n```',
        ].join("\n\n");

        const result = preprocessBlogMarkdown(source, "uuid-1", "https://cdn.example");
        expect(result.citedIds).toEqual(["refA", "refB"]);
        expect(result.markdown).toContain("![写真](https://cdn.example/article/uuid-1/assets/img0.avif)");
        expect(result.markdown).toContain("![カメラ](https://cdn.example/article/uuid-1/assets/img1.avif)");
        expect(result.markdown).toContain("[1](#ref-refA)と[2](#ref-refB)、再引用[1](#ref-refA)");
        expect(result.markdown).toContain("> **メモ**\n>\n> メモ内容");
        expect(result.markdown).toContain('<Image id="raw" />');
        expect(result.markdown).toContain('<Cite id="raw" />');
    });

    it("reads grouped names, LaTeX, and links from BibTeX as blog.nikomaru.dev does", () => {
        expect(
            parseBibtexSummary(
                "navi",
                "@misc{navi,\n  author = {{合宿免許自動車学校ナビ編集部}},\n  title = {特別項目とは？},\n  howpublished = {免許ナビ},\n  year = {2022},\n  url = {https://a.example/x},\n}",
            ),
        ).toEqual({
            id: "navi",
            authors: "合宿免許自動車学校ナビ編集部",
            title: "特別項目とは？",
            venue: "免許ナビ",
            year: "2022",
            url: "https://a.example/x",
        });

        const vaswani = parseBibtexSummary(
            "v",
            "@inproceedings{v, author={Ashish Vaswani and Shazeer, Noam and Niki Parmar and Jakob Uszkoreit}, title={Attention is {All} you Need}, year=2017, eprint={1706.03762}, archivePrefix={arXiv}}",
        );
        expect(vaswani.authors).toBe("Ashish Vaswani, Noam Shazeer, Niki Parmar et al.");
        expect(vaswani.title).toBe("Attention is All you Need");
        expect(vaswani.url).toBe("https://arxiv.org/abs/1706.03762");

        const accents = String.raw`@book{k, author={G{\"o}del, Kurt}, title={50\% of \{x\}}, url={javascript:alert(1)}}`;
        expect(parseBibtexSummary("k", accents)).toMatchObject({
            authors: "Kurt Gödel",
            title: "50% of {x}",
            url: "",
        });
        expect(parseBibtexSummary("missing", "").title).toBe("missing");
    });

    it("builds a BibTeX entry in the blog.nikomaru.dev format", () => {
        expect(toBlogBibtex({ slug: "ar6ozewf0n", title: "カメラを買ったよ", created: "2026-01-31T15:00:00Z" }))
            .toBe(`@misc{nikomaru_ar6ozewf0n,
  author = {Nikomaru},
  title = {カメラを買ったよ},
  year = {2026},
  month = feb,
  url = {https://www.nikomaru.dev/blog/ar6ozewf0n},
}`);

        const undated = toBlogBibtex({ slug: "%E3%81%82", title: "100% {a}_b \\ ~", created: null });
        expect(undated).toContain("title = {100\\% \\{a\\}\\_b \\textbackslash{} \\textasciitilde{}}");
        expect(undated).toContain("@misc{nikomaru_E38182,");
        expect(undated).not.toContain("year");
    });

    it("extracts plain excerpt and parses BibTeX summaries", () => {
        expect(extractBlogExcerpt('# 題名\n<Image id="x" />\n[リンク](https://example.com)だよ')).toBe(
            "題名 リンクだよ",
        );
        expect(
            parseBibtexSummary(
                "r1",
                `@misc{r1, title={Paper}, author={Alice}, year={2026}, url={https://example.com}}`,
            ),
        ).toEqual({
            id: "r1",
            title: "Paper",
            authors: "Alice",
            venue: "",
            year: "2026",
            url: "https://example.com",
        });
        const md = formatBlogPostMarkdown({
            title: "カメラを買ったよ",
            slug: "ar6ozewf0n",
            created: "2026-02-22",
            rawBody: "本文です。",
            references: [
                {
                    id: "r1",
                    title: "Paper",
                    authors: "Alice",
                    venue: "Conf",
                    year: "2026",
                    url: "https://example.com",
                },
            ],
        });
        expect(md).toContain("# カメラを買ったよ");
        expect(md).toContain("Published: 2026-02-22");
        expect(md).toContain("Canonical: https://www.nikomaru.dev/blog/ar6ozewf0n");
        expect(md).toContain("[1] Alice. [Paper](https://example.com) Conf, 2026");
    });
});
