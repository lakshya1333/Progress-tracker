import type { ReactNode } from "react";

interface Props { title?: string; subtitle?: string; action?: ReactNode; children: ReactNode; className?: string }

export default function Card({ title, subtitle, action, children, className = "" }: Props) {
  return (
    <section className={`min-w-0 rounded-2xl border bg-card/80 p-5 shadow-sm backdrop-blur ${className}`}>
      {(title || action) && (
        <header className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div>
            {title && <h2 className="font-semibold tracking-tight">{title}</h2>}
            {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}
