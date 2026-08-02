"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <html lang="pt-BR"><body><main className="module-page"><section className="card module-placeholder"><h1>NEXACT Connect temporariamente indisponível</h1><p>Recarregue a aplicação. Se o problema persistir, informe o horário ao suporte.</p><button onClick={reset}>Recarregar</button></section></main></body></html>;
}
