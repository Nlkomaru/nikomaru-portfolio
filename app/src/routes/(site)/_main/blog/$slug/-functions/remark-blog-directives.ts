import remarkDirective from "remark-directive";
import type { Processor } from "unified";

const ADMONITION_LABELS: Record<string, string> = {
    note: "メモ",
    tip: "ヒント",
    info: "情報",
    caution: "注意",
    danger: "警告",
};

const ALIGNMENTS = new Set(["center", "right"]);
const SOFT_BREAK = /^<SoftBreak\s*\/>$/;

interface MarkdownNode {
    type: string;
    name?: string;
    value?: string;
    data?: Record<string, unknown>;
    children?: MarkdownNode[];
}

function transform(node: MarkdownNode) {
    if (node.type === "html" && SOFT_BREAK.test(node.value ?? "")) {
        // 行に収まらないときだけ改行してよい位置の目印。
        node.type = "softBreak";
        // 値が残っていると、中身のある <wbr> になり描画に失敗する。
        delete node.value;
        node.children = [];
        node.data = { hName: "wbr" };
    } else if (node.type === "containerDirective") {
        const name = node.name ?? "";
        if (ALIGNMENTS.has(name)) {
            node.data = { hName: "div", hProperties: { dataAlign: name } };
        } else {
            node.data = { hName: "aside", hProperties: { dataAdmonition: name } };
            const label = { type: "text", value: ADMONITION_LABELS[name] ?? name };
            node.children?.unshift({ type: "paragraph", children: [{ type: "strong", children: [label] }] });
        }
    }
    for (const child of node.children ?? []) transform(child);
}

/** hagaki の `:::right` や `:::note` などの囲みと `<SoftBreak />` を、対応する要素に変換する。 */
export function remarkBlogDirectives(this: Processor) {
    remarkDirective.call(this);
    // `:name` と `::name` は使わない。「参考:foo」のような本文が消えないよう、`:::` だけを有効にする。
    const syntax = this.data().micromarkExtensions?.at(-1);
    const colon = syntax?.flow?.[58];
    if (syntax && Array.isArray(colon)) {
        syntax.flow = { 58: colon[0] };
        syntax.text = undefined;
    }
    return (tree: unknown) => transform(tree as MarkdownNode);
}
