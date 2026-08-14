import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const provider = await readFile("app/modules/identity/infrastructure/nexact-id-provider.ts", "utf8");
const cookie = await readFile("app/modules/identity/api/session-cookie.ts", "utf8");
const logger = await readFile("app/core/observability/logger.ts", "utf8");
const conversationRepository = await readFile("app/modules/conversations/infrastructure/d1-conversation-repository.ts", "utf8");
const searchProviders = await readFile("app/modules/search/infrastructure/database-search-providers.ts", "utf8");
const fileService = await readFile("app/modules/files/application/file-service.ts", "utf8");
const cloudUploadPolicy = await readFile("app/modules/cloud/application/upload-policy.ts", "utf8");
const cloudRepository = await readFile("app/modules/cloud/infrastructure/d1-cloud-repository.ts", "utf8");
const requestIntegrity = await readFile("app/core/security/request-integrity.ts", "utf8");
const apiHandler = await readFile("app/core/http/api-handler.ts", "utf8");
const worker = await readFile("worker/index.ts", "utf8");
const authRoute = await readFile("app/api/v1/auth/session/route.ts", "utf8");
const checks = [
  [provider.includes('environment === "development"'), "development identity must be environment-gated"],
  [provider.includes("jwtVerify"), "external tokens must be cryptographically verified"],
  [provider.includes('"oai-authenticated-user-id"') && provider.includes('"oai-authenticated-user-email"'), "private Sites ingress identity adapter"],
  [cookie.includes("HttpOnly") && cookie.includes("SameSite=Lax") && cookie.includes("Secure"), "session cookie flags"],
  [logger.includes("[REDACTED]"), "structured log redaction"],
  [conversationRepository.includes("cp.archived_at IS NULL") && conversationRepository.includes("c.status='active'"), "conversation audience isolation"],
  [searchProviders.includes("c.status='active'") && searchProviders.includes("g.status='active'") && searchProviders.includes("JOIN workspace_memberships wm") && searchProviders.includes("w.status!='deleted'"), "search context isolation"],
  [fileService.includes("validateCloudFile") && cloudUploadPolicy.includes("signature(extension,bytes)") && cloudUploadPolicy.includes("checksumSha256"), "centralized upload signature and integrity validation"],
  [cloudRepository.includes("CLOUD_VERSION_CONFLICT") && cloudRepository.includes("idempotency_key"), "Cloud optimistic concurrency and idempotency"],
  [cloudRepository.includes("s.revoked_at IS NULL") && cloudRepository.includes("s.expires_at IS NULL OR s.expires_at>?") && cloudRepository.includes('required==="download"'), "Cloud share revocation, expiration and permission enforcement"],
  [requestIntegrity.includes("sec-fetch-site") && requestIntegrity.includes("origin !== target.origin"), "cross-site mutation protection"],
  [requestIntegrity.includes("MAX_API_BODY_BYTES") && requestIntegrity.includes("PayloadTooLargeError"), "API request size guard"],
  [apiHandler.includes("no-store, max-age=0") && apiHandler.includes("safeErrorMessage"), "API cache and failure disclosure hardening"],
  [worker.includes("content-security-policy") && worker.includes("strict-transport-security") && worker.includes("permissions-policy"), "browser security headers"],
  [authRoute.includes('config.environment === "development" ? request.headers.get("x-nexact-development-subject")'), "development rate-limit key isolation"],
];
async function routeFiles(dir) { const entries=await readdir(dir,{withFileTypes:true}); return (await Promise.all(entries.map(entry=>entry.isDirectory()?routeFiles(join(dir,entry.name)):entry.name==="route.ts"?[join(dir,entry.name)]:[]))).flat(); }
const publicRoutes = new Set(["app\\api\\v1\\auth\\session\\route.ts", "app\\api\\v1\\health\\route.ts", "app\\api\\v1\\ready\\route.ts"]);
for (const route of await routeFiles(join("app","api","v1"))) {
  const source=await readFile(route,"utf8"), normalized=route.replaceAll("/","\\");
  checks.push([source.includes("withApiHandler"), `API handler contract: ${route}`]);
  if(!publicRoutes.has(normalized)) checks.push([source.includes("requireSession")||source.includes("requireCadSession"), `authenticated route: ${route}`]);
}
const failed = checks.filter(([ok]) => !ok).map(([, label]) => label);
if (failed.length) throw new Error(`Security contract failures: ${failed.join(", ")}`);
console.log("Security contracts: OK");
