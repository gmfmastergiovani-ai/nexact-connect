import { createRemoteJWKSet, errors, jwtVerify } from "jose";
import type { IdentityProvider } from "../application/ports";
import type { NexactIdentity } from "../domain/identity";
import { getConfig } from "@/app/core/config";
import { log } from "@/app/core/observability/logger";

const DEV_SUBJECT_HEADER = "x-nexact-development-subject";
const SITES_SUBJECT_HEADER = "oai-authenticated-user-id";
const SITES_EMAIL_HEADER = "oai-authenticated-user-email";
const SITES_NAME_HEADER = "oai-authenticated-user-full-name";
const SITES_NAME_ENCODING_HEADER = "oai-authenticated-user-full-name-encoding";

function sitesDisplayName(request: Request, email: string): string {
  const value = request.headers.get(SITES_NAME_HEADER);
  if (!value) return email;
  if (request.headers.get(SITES_NAME_ENCODING_HEADER) !== "percent-encoded-utf-8") {
    return value;
  }
  try {
    return decodeURIComponent(value);
  } catch {
    return email;
  }
}

export class NexactIdProvider implements IdentityProvider {
  private readonly config = getConfig();
  private readonly jwks = createRemoteJWKSet(new URL(this.config.nexactId.jwksUri));

  async authenticate(request: Request): Promise<NexactIdentity | null> {
    const authorization = request.headers.get("authorization");
    if (authorization?.startsWith("Bearer ")) {
      const token = authorization.slice("Bearer ".length);
      let payload;
      try {
        ({ payload } = await jwtVerify(token, this.jwks, {
          issuer: this.config.nexactId.issuer,
          audience: this.config.nexactId.audience,
          algorithms: this.config.nexactId.algorithms,
          clockTolerance: this.config.nexactId.clockToleranceSeconds,
          maxTokenAge: this.config.nexactId.maxTokenAge,
        }));
      } catch (error) {
        if (error instanceof errors.JOSEError) {
          log("warn", "identity.token.rejected", { errorCode: error.code });
          return null;
        }
        throw error;
      }
      if (!payload.sub || typeof payload.email !== "string") return null;

      return {
        subjectId: payload.sub,
        issuer: payload.iss ?? this.config.nexactId.issuer,
        displayName:
          typeof payload.name === "string" ? payload.name : payload.email,
        email: payload.email,
        avatarUrl: typeof payload.picture === "string" ? payload.picture : null,
        locale: typeof payload.locale === "string" ? payload.locale : "pt-BR",
        roles: Array.isArray(payload.roles)
          ? payload.roles.filter((role: unknown): role is string => typeof role === "string")
          : ["user"],
      };
    }

    // Sites private ingress authenticates the visitor and replaces these
    // headers before dispatching the request to the application worker.
    const sitesSubject = request.headers.get(SITES_SUBJECT_HEADER);
    const sitesEmail = request.headers.get(SITES_EMAIL_HEADER);
    if (sitesSubject && sitesEmail) {
      return {
        subjectId: sitesSubject,
        issuer: "https://sites.openai.com",
        displayName: sitesDisplayName(request, sitesEmail),
        email: sitesEmail,
        avatarUrl: null,
        locale: "pt-BR",
        roles: ["user"],
      };
    }

    if (this.config.environment === "development") {
      const subject = request.headers.get(DEV_SUBJECT_HEADER);
      if (subject) {
        return {
          subjectId: subject,
          issuer: "https://development.id.nexact.local",
          displayName: request.headers.get("x-nexact-development-name") ?? "Usuário NEXACT",
          email:
            request.headers.get("x-nexact-development-email") ??
            `${subject}@development.nexact.local`,
          avatarUrl: null,
          locale: "pt-BR",
          roles: ["user"],
        };
      }
    }

    return null;
  }

  logoutUrl(returnTo: string): string {
    const url = new URL(this.config.nexactId.logoutUri);
    url.searchParams.set("post_logout_redirect_uri", returnTo);
    return url.href;
  }
}
