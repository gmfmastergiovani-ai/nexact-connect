export type AppEnvironment = "development" | "homologation" | "production";
export type LogLevel = "debug" | "info" | "warn" | "error";

export interface AppConfig {
  appName: string;
  appVersion: string;
  environment: AppEnvironment;
  logLevel: LogLevel;
  cloud: { defaultQuotaBytes: number };
  communities: { creationEnabled: boolean; maxOwnedPerUser: number };
  nexactId: {
    issuer: string;
    audience: string;
    jwksUri: string;
    logoutUri: string;
    algorithms: ("RS256" | "ES256")[];
    clockToleranceSeconds: number;
    maxTokenAge: string;
  };
}

const ENVIRONMENTS = new Set<AppEnvironment>([
  "development",
  "homologation",
  "production",
]);
const LOG_LEVELS = new Set<LogLevel>(["debug", "info", "warn", "error"]);

export function loadConfig(
  source: Record<string, string | undefined> = process.env,
): AppConfig {
  const environment =
    source.NEXACT_ENV ??
    (source.NODE_ENV === "development" ? "development" : "production");
  const logLevel = source.NEXACT_LOG_LEVEL ?? "info";

  if (!ENVIRONMENTS.has(environment as AppEnvironment)) {
    throw new Error(`Invalid NEXACT_ENV: ${environment}`);
  }
  if (!LOG_LEVELS.has(logLevel as LogLevel)) {
    throw new Error(`Invalid NEXACT_LOG_LEVEL: ${logLevel}`);
  }

  const issuer = source.NEXACT_ID_ISSUER ?? "https://id.nexact.example";
  let issuerUrl: URL;
  try {
    issuerUrl = new URL(issuer);
  } catch {
    throw new Error("NEXACT_ID_ISSUER must be an absolute URL");
  }
  if (issuerUrl.protocol !== "https:") {
    throw new Error("NEXACT_ID_ISSUER must use HTTPS");
  }

  const jwksUri = new URL(
    source.NEXACT_ID_JWKS_URI ?? "/.well-known/jwks.json",
    issuerUrl,
  );
  const logoutUri = new URL(source.NEXACT_ID_LOGOUT_URI ?? "/logout", issuerUrl);
  if (jwksUri.protocol !== "https:" || logoutUri.protocol !== "https:") {
    throw new Error("NEXACT ID endpoints must use HTTPS");
  }
  const algorithms = (source.NEXACT_ID_ALGORITHMS ?? "RS256")
    .split(",")
    .map((value) => value.trim())
    .filter((value): value is "RS256" | "ES256" => value === "RS256" || value === "ES256");
  if (algorithms.length === 0) throw new Error("NEXACT_ID_ALGORITHMS must contain RS256 or ES256");
  const clockToleranceSeconds = Number(source.NEXACT_ID_CLOCK_TOLERANCE_SECONDS ?? "30");
  if (!Number.isInteger(clockToleranceSeconds) || clockToleranceSeconds < 0 || clockToleranceSeconds > 120) {
    throw new Error("NEXACT_ID_CLOCK_TOLERANCE_SECONDS must be an integer between 0 and 120");
  }
  const defaultQuotaBytes = Number(source.NEXACT_CLOUD_DEFAULT_QUOTA_BYTES ?? String(1024 * 1024 * 1024));
  if (!Number.isSafeInteger(defaultQuotaBytes) || defaultQuotaBytes < 20 * 1024 * 1024) throw new Error("NEXACT_CLOUD_DEFAULT_QUOTA_BYTES must be an integer of at least 20 MiB");
  const maxOwnedCommunities = Number(source.NEXACT_COMMUNITIES_MAX_OWNED ?? "10");
  if (!Number.isInteger(maxOwnedCommunities) || maxOwnedCommunities < 1 || maxOwnedCommunities > 100) {
    throw new Error("NEXACT_COMMUNITIES_MAX_OWNED must be an integer between 1 and 100");
  }

  return Object.freeze({
    appName: source.NEXACT_APP_NAME ?? "nexact-connect",
    appVersion: source.NEXACT_APP_VERSION ?? "0.1.0",
    environment: environment as AppEnvironment,
    logLevel: logLevel as LogLevel,
    cloud: { defaultQuotaBytes },
    communities: {
      creationEnabled: source.NEXACT_COMMUNITIES_CREATION_ENABLED !== "false",
      maxOwnedPerUser: maxOwnedCommunities,
    },
    nexactId: {
      issuer: issuerUrl.href.replace(/\/$/, ""),
      audience: source.NEXACT_ID_AUDIENCE ?? "nexact-connect",
      jwksUri: jwksUri.href,
      logoutUri: logoutUri.href,
      algorithms,
      clockToleranceSeconds,
      maxTokenAge: source.NEXACT_ID_MAX_TOKEN_AGE ?? "15m",
    },
  });
}

let cachedConfig: AppConfig | undefined;

export function getConfig(): AppConfig {
  cachedConfig ??= loadConfig();
  return cachedConfig;
}
