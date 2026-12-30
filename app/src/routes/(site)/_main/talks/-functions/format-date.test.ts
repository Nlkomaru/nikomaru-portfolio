import { expect, test } from "vitest";
import { dateYear, formatShortDate } from "./format-date";

test("formats dates in Japan time regardless of the runtime time zone", () => {
    expect(formatShortDate("2026-12-10T15:00:00Z")).toBe("Dec 11");
    expect(formatShortDate("2026-02-02")).toBe("Feb 02");
    expect(formatShortDate(null)).toBe("—");
    expect(formatShortDate("invalid")).toBe("—");
    expect(dateYear("2025-12-31T15:00:00Z")).toBe(2026);
});
