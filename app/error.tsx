"use client";

import { useEffect } from "react";
import { Button } from "@/app/components/ui/Button";

export default function ErrorBoundary({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error("route.error", { name: error.name, digest: error.digest }), [error]);
  return <main className="module-page"><section className="card module-placeholder"><h1>Não foi possível carregar esta área</h1><p>A ocorrência foi registrada. Tente novamente sem perder o restante da sessão.</p><Button onClick={reset}>Tentar novamente</Button></section></main>;
}
