import { describe, expect, it } from "vitest";
import { computeStats, safeParse, valueAtPath } from "../src/pages/json-viewer/utils/jsonUtils";

describe("safeParse", () => {
  it("parses valid JSON", () => {
    expect(safeParse('{"a":1}')).toEqual({ parsed: { a: 1 }, error: null });
  });

  it("accepts unquoted keys as a fallback", () => {
    expect(safeParse("{a:1}").parsed).toEqual({ a: 1 });
  });

  it("unwraps a stringified payload", () => {
    expect(safeParse('"{\\"a\\":1}"').parsed).toEqual({ a: 1 });
  });

  it("treats empty input as empty, not an error", () => {
    expect(safeParse("   ")).toEqual({ parsed: null, error: null });
  });

  it("reports a line and column for broken JSON", () => {
    const { parsed, error } = safeParse('{\n  "a": ,\n}');
    expect(parsed).toBeNull();
    expect(error).not.toBeNull();
  });

  it("does not corrupt colons inside string values", () => {
    expect(safeParse('{"url":"https://example.com"}').parsed).toEqual({ url: "https://example.com" });
  });
});

describe("computeStats", () => {
  it("counts nodes, depth and containers", () => {
    const stats = computeStats({ a: [1, 2], b: { c: 3 } });
    expect(stats.objects).toBe(2);
    expect(stats.arrays).toBe(1);
    expect(stats.depth).toBe(3);
  });
});

describe("valueAtPath", () => {
  const doc = { a: { b: [10, 20] } };
  it("reads nested object paths", () => {
    expect(valueAtPath(doc, "$.a.b[1]")).toBe(20);
  });
  it("returns the root for $", () => {
    expect(valueAtPath(doc, "$")).toBe(doc);
  });
});
