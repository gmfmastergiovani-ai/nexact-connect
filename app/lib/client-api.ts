"use client";

let sessionPromise: Promise<boolean> | null = null;

export class ApiClientError extends Error {
  constructor(public readonly code:string,message:string,public readonly status:number,public readonly details?:Record<string,unknown>){super(message);this.name="ApiClientError";}
}

export async function ensureSession(): Promise<boolean> {
  sessionPromise ??= establishSession();
  try {
    return await sessionPromise;
  } catch (error) {
    sessionPromise = null;
    throw error;
  }
}

async function request(path: string, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);
  try {
    return await fetch(path, { ...init, signal: controller.signal, cache: "no-store" });
  } finally {
    clearTimeout(timeout);
  }
}

async function establishSession(): Promise<boolean> {
  const current = await request("/api/v1/auth/session");
  if (current.ok) return true;

  const response = await request("/api/v1/auth/session", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-nexact-development-subject": "preview-user",
      "x-nexact-development-name": "Giovani Marques",
      "x-nexact-development-email": "giovani@nexact.local",
    },
    body: JSON.stringify({
      device: {
        fingerprint: "nexact-connect-preview-device",
        platform: "web",
        clientName: "NEXACT Connect Preview",
      },
    }),
  });
  return response.ok;
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  if (!(await ensureSession())) throw new Error("Não foi possível estabelecer uma sessão segura");
  const multipart = init?.body instanceof FormData;
  const response = await request(path, {
    ...init,
    headers: { ...(multipart ? {} : { "content-type": "application/json" }), ...init?.headers },
  });
  const contentType = response.headers.get("content-type") ?? "";
  const body = contentType.includes("application/json")
    ? ((await response.json()) as T & { error?: { code?:string;message?: string;details?:Record<string,unknown> } })
    : ({} as T & { error?: { code?:string;message?: string;details?:Record<string,unknown> } });
  if (!response.ok) throw new ApiClientError(body.error?.code??"REQUEST_FAILED",body.error?.message ?? "Não foi possível concluir a operação",response.status,body.error?.details);
  return body;
}
