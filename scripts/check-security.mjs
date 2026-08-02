import { readFile } from "node:fs/promises";

const provider = await readFile("app/modules/identity/infrastructure/nexact-id-provider.ts", "utf8");
const cookie = await readFile("app/modules/identity/api/session-cookie.ts", "utf8");
const logger = await readFile("app/core/observability/logger.ts", "utf8");
const checks = [
  [provider.includes('environment === "development"'), "development identity must be environment-gated"],
  [provider.includes("jwtVerify"), "external tokens must be cryptographically verified"],
  [cookie.includes("HttpOnly") && cookie.includes("SameSite=Lax") && cookie.includes("Secure"), "session cookie flags"],
  [logger.includes("[REDACTED]"), "structured log redaction"],
];
const failed = checks.filter(([ok]) => !ok).map(([, label]) => label);
if (failed.length) throw new Error(`Security contract failures: ${failed.join(", ")}`);
console.log("Security contracts: OK");
