/** ID を view-transition-name に使える識別子にする。記号は CSS の識別子として無効なため置き換える。 */
export function viewTransitionName(kind: "node" | "title", id: string): string {
    return `${kind}-${id.replace(/[^\w-]/g, "-")}`;
}
