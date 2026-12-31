import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Markdown from "react-markdown";
import { describe, expect, it } from "vitest";
import { remarkBlogDirectives } from "./remark-blog-directives";

const render = (source: string) =>
    renderToStaticMarkup(createElement(Markdown, { remarkPlugins: [remarkBlogDirectives] }, source)).replace(
        /\n(?=<)/g,
        "",
    );

describe("remarkBlogDirectives", () => {
    it("aligns blocks inside a quote and across paragraphs", () => {
        expect(render("> 引用\n>\n> :::right\n> ― 著者、<SoftBreak />『題名』\n> :::")).toBe(
            '<blockquote><p>引用</p><div data-align="right"><p>― 著者、<wbr/>『題名』</p></div></blockquote>',
        );
        expect(render(":::right\n一段落目\n\n二段落目\n:::")).toBe(
            '<div data-align="right"><p>一段落目</p><p>二段落目</p></div>',
        );
    });

    it("labels admonitions", () => {
        expect(render(":::note\nメモ内容\n:::")).toBe(
            '<aside data-admonition="note"><p><strong>メモ</strong></p><p>メモ内容</p></aside>',
        );
    });

    it("keeps colons in text and marks in code", () => {
        expect(render("参考:foo と 10:30\n\n::bar")).toBe("<p>参考:foo と 10:30</p><p>::bar</p>");
        expect(render("`<SoftBreak />`")).toBe("<p><code>&lt;SoftBreak /&gt;</code></p>");
    });
});
