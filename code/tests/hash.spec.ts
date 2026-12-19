import { describe, expect, it } from "vitest";
import {
  ALGORITHMS,
  algorithmById,
  algorithmsOfKind,
  bytesToHex,
  defaultParams,
  digestsMatch,
  formatBytes,
  hexToBytes,
  normaliseDigest,
  presentDigest,
  runAlgorithm,
} from "../src/pages/hash/utils/hash";

describe("registry", () => {
  it("groups algorithms by type", () => {
    expect(ALGORITHMS.map((algorithm) => algorithm.id)).toEqual([
      "SHA-1",
      "SHA-256",
      "SHA-384",
      "SHA-512",
      "HMAC-SHA-1",
      "HMAC-SHA-256",
      "HMAC-SHA-384",
      "HMAC-SHA-512",
    ]);
    expect(algorithmsOfKind("checksum").map((a) => a.id)).toEqual([
      "SHA-1",
      "SHA-256",
      "SHA-384",
      "SHA-512",
    ]);
    expect(algorithmsOfKind("hmac").every((a) => a.id.startsWith("HMAC-"))).toBe(true);
  });

  it("falls back to SHA-256 for an unknown id", () => {
    expect(algorithmById("nope").id).toBe("SHA-256");
  });

  it("derives empty values for algorithm parameters", () => {
    expect(defaultParams(algorithmById("HMAC-SHA-256"))).toEqual({ key: "" });
    expect(defaultParams(algorithmById("SHA-256"))).toEqual({});
  });

  it("only offers a file for algorithms that take bytes", () => {
    expect(algorithmById("SHA-256").file).toBe(true);
    expect(algorithmById("HMAC-SHA-256").file).toBe(true);
  });
});

describe("Web Crypto algorithms", () => {
  it("computes SHA-256 using the browser's built-in API", async () => {
    const text = "abc";
    const data = new TextEncoder().encode(text);
    const digest = await runAlgorithm({
      spec: algorithmById("SHA-256"),
      data,
      params: {},
    });

    expect(digest).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });

  it("computes HMAC-SHA256 using the browser's built-in API", async () => {
    const text = "what do ya want for nothing?";
    const digest = await runAlgorithm({
      spec: algorithmById("HMAC-SHA-256"),
      data: new TextEncoder().encode(text),
      params: { key: "Jefe" },
    });

    expect(digest).toBe("5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843");
  });
});

describe("digest presentation", () => {
  it("converts hex to base64 and the URL-safe variant", () => {
    expect(presentDigest("0fa0ff00", "hex")).toBe("0fa0ff00");
    expect(presentDigest("0fa0ff00", "base64")).toBe("D6D/AA==");
    expect(presentDigest("0fa0ff00", "base64url")).toBe("D6D_AA");
  });

  it("round-trips hex and bytes", () => {
    expect(bytesToHex(hexToBytes("deadbeef"))).toBe("deadbeef");
  });
});

describe("comparison", () => {
  it("ignores spacing, colons and case", () => {
    expect(normaliseDigest(" 0F:A0 ff:00 ")).toBe("0fa0ff00");
    expect(digestsMatch("0fa0ff00", "0F:A0 FF 00")).toBe(true);
  });

  it("rejects a mismatch and treats empty as no match", () => {
    expect(digestsMatch("0fa0ff00", "deadbeef")).toBe(false);
    expect(digestsMatch("", "")).toBe(false);
  });
});

describe("formatBytes", () => {
  it("scales the unit", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2.0 KB");
  });
});

