export type AppEnvironment = "development" | "homologation" | "production";
export type LogLevel = "debug" | "info" | "warn" | "error";

export interface AppConfig {
  appName: string;
  appVersion: string;
  environment: AppEnvironment;
  logLevel: LogLevel;
  nexactId: {
    issuer: string;
    audience: string;
    jwksUri: string;
    logoutUri: string;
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

  return Object.freeze({
    appName: source.NEXACT_APP_NAME ?? "nexact-connect",
    appVersion: source.NEXACT_APP_VERSION ?? "0.1.0",
    environment: environment as AppEnvironment,
    logLevel: logLevel as LogLevel,
    nexactId: {
      issuer: issuerUrl.origin,
      audience: source.NEXACT_ID_AUDIENCE ?? "nexact-connect",
      jwksUri: jwksUri.href,
      logoutUri: logoutUri.href,
    },
  });
}

let cachedConfig: AppConfig | undefined;

export function getConfig(): AppConfig {
  cachedConfig ??= loadConfig();
  return cachedConfig;
}
