export const SCOPE_OPTIONS = [
  "openid",
  "email",
  "phone",
  "profile",
  "aws.cognito.signin.user.admin",
] as const;

export const ROUTE_PATHS = ["/login", "/oauth2/authorize", "/logout", "/signup"] as const;

export const RESPONSE_TYPES = [
  { value: "code", label: "code - Authorization Code Grant" },
  { value: "token", label: "token - Implicit Grant" },
] as const;

export type ResponseType = (typeof RESPONSE_TYPES)[number]["value"];

export interface CognitoConfig {
  domain: string;
  routePath: string;
  responseType: ResponseType;
  clientId: string;
  redirectUri: string;
  scopes: string[];
  identityProvider: string;
  state: string;
  nonce: string;
  codeChallenge: string;
  codeChallengeMethod: "S256" | "plain";
}

export const EMPTY_CONFIG: CognitoConfig = {
  domain: "",
  routePath: "/login",
  responseType: "code",
  clientId: "",
  redirectUri: "",
  scopes: ["openid", "email"],
  identityProvider: "",
  state: "",
  nonce: "",
  codeChallenge: "",
  codeChallengeMethod: "S256",
};

export type FieldErrors = Partial<Record<"domain" | "clientId" | "redirectUri", string>>;

export function validate(config: CognitoConfig): FieldErrors {
  const errors: FieldErrors = {};

  if (!config.domain.trim()) {
    errors.domain = "A Cognito domain is required.";
  } else {
    try {
      const url = new URL(config.domain);
      if (url.protocol !== "https:" && url.hostname !== "localhost") {
        errors.domain = "The domain should use https.";
      }
    } catch {
      errors.domain = "Enter a full URL, for example https://your-domain.auth.eu-west-1.amazoncognito.com";
    }
  }

  if (!config.clientId.trim()) {
    errors.clientId = "The app client id is required.";
  } else if (!/^[a-z0-9]+$/i.test(config.clientId)) {
    errors.clientId = "A Cognito client id is alphanumeric only.";
  }

  if (!config.redirectUri.trim()) {
    errors.redirectUri = "A redirect URI is required.";
  } else {
    try {
      new URL(config.redirectUri);
    } catch {
      errors.redirectUri = "Enter a full URL, for example https://example.com/callback";
    }
  }

  return errors;
}

/** Builds the Hosted UI URL. Returns an empty string when required fields are missing. */
export function buildUrl(config: CognitoConfig): string {
  if (Object.keys(validate(config)).length > 0) return "";

  try {
    const origin = new URL(config.domain).origin;
    const url = new URL(`${origin}${config.routePath}`);

    url.searchParams.set("response_type", config.responseType);
    url.searchParams.set("client_id", config.clientId.trim());
    url.searchParams.set("redirect_uri", config.redirectUri.trim());

    if (config.scopes.length) url.searchParams.set("scope", config.scopes.join(" "));
    if (config.identityProvider.trim()) url.searchParams.set("identity_provider", config.identityProvider.trim());
    if (config.state.trim()) url.searchParams.set("state", config.state.trim());
    if (config.nonce.trim()) url.searchParams.set("nonce", config.nonce.trim());
    if (config.codeChallenge.trim()) {
      url.searchParams.set("code_challenge", config.codeChallenge.trim());
      url.searchParams.set("code_challenge_method", config.codeChallengeMethod);
    }

    // URLSearchParams already serialises spaces as '+', which is what Cognito expects.
    return url.toString();
  } catch {
    return "";
  }
}

/** Reads an existing Hosted UI URL back into the form. */
export function parseUrl(input: string, current: CognitoConfig): { config: CognitoConfig; error: string | null } {
  const trimmed = input.trim();
  if (!trimmed) return { config: current, error: null };

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return { config: current, error: "That does not look like a complete URL yet." };
  }

  const q = url.searchParams;
  const scope = q.get("scope");
  const method = q.get("code_challenge_method");

  return {
    config: {
      domain: url.origin,
      routePath: (ROUTE_PATHS as readonly string[]).includes(url.pathname) ? url.pathname : current.routePath,
      responseType: q.get("response_type") === "token" ? "token" : "code",
      clientId: q.get("client_id") ?? "",
      redirectUri: q.get("redirect_uri") ?? "",
      scopes: scope ? scope.split(/[\s+]+/).filter(Boolean) : [],
      identityProvider: q.get("identity_provider") ?? "",
      state: q.get("state") ?? "",
      nonce: q.get("nonce") ?? "",
      codeChallenge: q.get("code_challenge") ?? "",
      codeChallengeMethod: method === "plain" ? "plain" : "S256",
    },
    error: null,
  };
}

/** Random, URL-safe value for `state` / `nonce`. */
export function randomToken(bytes = 16): string {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return Array.from(buf)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
