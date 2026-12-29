"use client";
import { useId, type ComponentProps, type ReactNode } from "react";

type Shared = { label: ReactNode; hint?: ReactNode; error?: string; className?: string };
/** A labelled input. The hint and the problem are tied to it, so screen readers read them together. */
export function TextField({ label, hint, error, className = "", ...input }: Shared & Omit<ComponentProps<"input">, "className">) {
  const id = useId();
  return (
    <div className={`field ${className}`}>
      <span><label htmlFor={id}>{label}</label></span>
      <input id={id} className="input" aria-invalid={error ? true : undefined} aria-describedby={error || hint ? `${id}-note` : undefined} {...input} />
      {(error || hint) && <p id={`${id}-note`} className={error ? "problem" : "hint"}>{error ?? hint}</p>}
    </div>
  );
}
export function TextArea({ label, hint, error, className = "", ...input }: Shared & Omit<ComponentProps<"textarea">, "className">) {
  const id = useId();
  return (
    <div className={`field ${className}`}>
      <span><label htmlFor={id}>{label}</label></span>
      <textarea id={id} className="input" aria-invalid={error ? true : undefined} aria-describedby={error || hint ? `${id}-note` : undefined} {...input} />
      {(error || hint) && <p id={`${id}-note`} className={error ? "problem" : "hint"}>{error ?? hint}</p>}
    </div>
  );
}
