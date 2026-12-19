import { describe, expect, it } from "vitest";
import {
  base64Decode,
  base64Encode,
  base64UrlDecode,
  base64UrlEncode,
  codecById,
  hexDecode,
  hexEncode,
  jwtDecode,
  base32Decode,
  base32Encode,
  base58Decode,
  base58Encode,
  hexDump,
  runCodec,
  unicodeEscape,
  unicodeUnescape,
} from "../src/pages/encoder-decoder/utils/codecs";

describe("base64", () => {
  it("round-trips ASCII", () => {
    expect(base64Decode(base64Encode("hello world"))).toBe("hello world");
  });

  it("round-trips multi-byte UTF-8", () => {
    const text = "héllo — 日本語 🎉";
    expect(base64Decode(base64Encode(text))).toBe(text);
  });

  it("rejects non-Base64 input", () => {
    expect(() => base64Decode("not base64!!")).toThrow();
  });
});

describe("base64url", () => {
  it("strips padding and uses the URL-safe alphabet", () => {
    const encoded = base64UrlEncode("subjects?_d=1");
    expect(encoded).not.toMatch(/[+/=]/);
    expect(base64UrlDecode(encoded)).toBe("subjects?_d=1");
  });
});

describe("hex", () => {
  it("round-trips UTF-8", () => {
    expect(hexDecode(hexEncode("héllo"))).toBe("héllo");
  });

  it("tolerates separators and 0x prefixes", () => {
    expect(hexDecode("0x68 65:6c-6c 6f")).toBe("hello");
  });

  it("rejects odd-length input", () => {
    expect(() => hexDecode("abc")).toThrow();
  });
});

describe("unicode escapes", () => {
  it("round-trips non-ASCII characters", () => {
    expect(unicodeEscape("é")).toBe("\\u00e9");
    expect(unicodeUnescape("\\u00e9")).toBe("é");
  });
});

describe("jwt", () => {
  it("decodes the header and payload", () => {
    const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
    const payload = base64UrlEncode(JSON.stringify({ sub: "123", name: "Ada" }));
    const result = JSON.parse(jwtDecode(`${header}.${payload}.sig`));
    expect(result.header.alg).toBe("HS256");
    expect(result.payload.name).toBe("Ada");
  });

  it("rejects a token without a payload", () => {
    expect(() => jwtDecode("onlyonepart")).toThrow();
  });
});

describe("runCodec", () => {
  it("returns an error object rather than throwing", () => {
    const result = runCodec(codecById("hex"), "decode", "zz");
    expect(result.value).toBe("");
    expect(result.error).toBeTruthy();
  });

  it("passes empty input straight through", () => {
    expect(runCodec(codecById("base64"), "encode", "")).toEqual({ value: "", error: null });
  });
});

describe("base32", () => {
  it("matches RFC 4648 vectors", () => {
    expect(base32Encode("foobar")).toBe("MZXW6YTBOI======");
    expect(base32Decode("MZXW6YTBOI======")).toBe("foobar");
  });

  it("round-trips UTF-8 and rejects stray characters", () => {
    expect(base32Decode(base32Encode("héllo"))).toBe("héllo");
    expect(() => base32Decode("0189")).toThrow();
  });
});

describe("base58", () => {
  it("round-trips text", () => {
    expect(base58Decode(base58Encode("hello world"))).toBe("hello world");
  });

  it("excludes the ambiguous characters", () => {
    expect(base58Encode("hello world")).not.toMatch(/[0OIl]/);
    expect(() => base58Decode("abc0")).toThrow();
  });
});

describe("hexDump", () => {
  it("writes an offset, hex bytes and an ASCII column", () => {
    const dump = hexDump("hello");
    expect(dump).toContain("00000000");
    expect(dump).toContain("68 65 6c 6c 6f");
    expect(dump).toContain("|hello|");
  });

  it("wraps every 16 bytes", () => {
    expect(hexDump("x".repeat(20)).split("\n")).toHaveLength(2);
  });
});
