import type { ReactNode } from "react";

interface CardProps {
  title: string;
  children: ReactNode;
  accent?: boolean;
  className?: string;
}

export function Card({ title, children, accent = false, className = "" }: CardProps) {
  return (
    <section
      className={`rounded-xl border border-border bg-surface p-6 shadow-card ${
        accent ? "border-l-[3px] border-l-accent" : ""
      } ${className}`}
    >
      <h3 className="mb-3 font-heading text-base font-medium text-text-primary">
        {title}
      </h3>
      {children}
    </section>
  );
}

