import type { LucideIcon } from "lucide-react";

export function ModulePlaceholder({ icon: Icon, title, description, phase }: { icon: LucideIcon; title: string; description: string; phase: string }) {
  return (
    <section className="card placeholder">
      <div>
        <div className="placeholder-icon"><Icon size={28} /></div>
        <span className="eyebrow">{phase}</span>
        <h1>{title}</h1>
        <p>{description}</p>
        <span className="badge">Estrutura preparada</span>
      </div>
    </section>
  );
}

