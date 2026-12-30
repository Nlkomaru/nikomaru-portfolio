// サーバー (UTC) とブラウザで日付が食い違うとハイドレーションに失敗するため、日本時間に固定する。
const timeZone = "Asia/Tokyo";
const shortDate = new Intl.DateTimeFormat("en-US", { timeZone, month: "short", day: "2-digit" });
const year = new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric" });

function parseDate(raw: string | null | undefined): Date | null {
    const date = raw ? new Date(raw) : null;
    return date && !Number.isNaN(date.getTime()) ? date : null;
}

/** 短い「Feb 12」形式の日付ラベル。読み取れなければ「—」。 */
export function formatShortDate(raw: string | null | undefined): string {
    const date = parseDate(raw);
    return date ? shortDate.format(date) : "—";
}

/** 一覧をまとめる年。読み取れなければ今年。 */
export function dateYear(raw: string | null | undefined): number {
    return Number(year.format(parseDate(raw) ?? new Date()));
}
