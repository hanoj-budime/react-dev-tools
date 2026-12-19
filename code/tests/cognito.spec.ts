import { describe, expect, it } from "vitest";
import { EMPTY_CONFIG, buildUrl, parseUrl, validate } from "../src/pages/cognito-hosted-ui/utils/cognito";

const BASE = {
  ...EMPTY_CONFIG,
  domain: "https://demo.auth.eu-west-1.amazoncognito.com",
  clientId: "1h57kf5cpq17m0eml12eg7",
  redirectUri: "https://example.com/callback",
  scopes: ["openid", "email"],
};

describe("validate", () => {
  it("flags every missing required field", () => {
    const errors = validate(EMPTY_CONFIG);
    expect(Object.keys(errors).sort()).toEqual(["clientId", "domain", "redirectUri"]);
  });

  it("accepts a complete config", () => {
    expect(validate(BASE)).toEqual({});
  });

  it("rejects a non-alphanumeric client id", () => {
    expect(validate({ ...BASE, clientId: "has-dash" }).clientId).toBeTruthy();
  });
});

describe("buildUrl", () => {
  it("returns an empty string while required fields are missing", () => {
    expect(buildUrl(EMPTY_CONFIG)).toBe("");
  });

  it("joins scopes with + rather than %20", () => {
    const url = buildUrl(BASE);
    expect(url).toContain("scope=openid+email");
    expect(url).not.toContain("%20");
  });

  it("omits optional parameters that are blank", () => {
    const url = buildUrl(BASE);
    expect(url).not.toContain("identity_provider");
    expect(url).not.toContain("state=");
  });

  it("includes PKCE parameters together", () => {
    const url = buildUrl({ ...BASE, codeChallenge: "abc123" });
    expect(url).toContain("code_challenge=abc123");
    expect(url).toContain("code_challenge_method=S256");
  });
});

describe("parseUrl", () => {
  it("round-trips a generated URL", () => {
    const url = buildUrl({ ...BASE, identityProvider: "Google", state: "xyz" });
    const { config, error } = parseUrl(url, EMPTY_CONFIG);
    expect(error).toBeNull();
    expect(config.clientId).toBe(BASE.clientId);
    expect(config.redirectUri).toBe(BASE.redirectUri);
    expect(config.scopes).toEqual(["openid", "email"]);
    expect(config.identityProvider).toBe("Google");
    expect(config.state).toBe("xyz");
  });

  it("reports partial input without throwing", () => {
    const { error } = parseUrl("https://", EMPTY_CONFIG);
    expect(error).toBeTruthy();
  });
});
