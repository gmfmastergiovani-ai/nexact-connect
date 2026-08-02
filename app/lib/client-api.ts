"use client";

let sessionPromise: Promise<boolean> | null = null;

export async function ensureSession(): Promise<boolean> {
  sessionPromise ??= establishSession();
  return sessionPromise;
}

async function establishSession(): Promise<boolean> {
  const current = await fetch("/api/v1/auth/session", { cache: "no-store" });
  if (current.ok) return true;

  const response = await fetch("/api/v1/auth/session", {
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
  await ensureSession();
  const response = await fetch(path, {
    ...init,
    headers: { "content-type": "application/json", ...init?.headers },
    cache: "no-store",
  });
  const body = (await response.json()) as T & { error?: { message?: string } };
  if (!response.ok) throw new Error(body.error?.message ?? "Não foi possível concluir a operação");
  return body;
}

