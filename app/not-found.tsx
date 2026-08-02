import Link from "next/link";

export default function NotFound() {
  return <main className="module-page"><section className="card module-placeholder"><h1>Página não encontrada</h1><p>O endereço não existe ou não está disponível para este contexto.</p><Link className="button" href="/">Voltar ao início</Link></section></main>;
}
