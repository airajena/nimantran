"use client";
import { useEffect, useId, useRef, type ReactNode } from "react";

/** The browser's own dialog: it holds the focus, closes on Escape and gives the focus back afterwards. */
export function Dialog({ open, onClose, labelledBy, className, children }: { open: boolean; onClose: () => void; labelledBy: string; className: string; children: ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = box.current!; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return <dialog ref={box} aria-labelledby={labelledBy} onClose={() => open && onClose()} className={`overflow-y-auto bg-ivory text-ink ${className}`}>{open && children}</dialog>;
}

/** A question that needs an answer before going on. Escape and "Go back" always leave things as they were. */
export function Modal({ open, onClose, title, children, actions, back = "Go back" }: { open: boolean; onClose: () => void; title: string; children: ReactNode; actions?: ReactNode; back?: string }) {
  const id = useId();
  return (
    <Dialog open={open} onClose={onClose} labelledBy={id} className="m-0 mt-auto max-h-[92dvh] w-full max-w-none p-6 shadow-float backdrop:bg-wine-deep/60 sm:m-auto sm:w-[min(34rem,92vw)] sm:p-9">
      <h2 id={id} className="h2">{title}</h2>
      <div className="mt-4">{children}</div>
      <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end sm:gap-6"><button type="button" className="link min-h-11 font-medium" onClick={onClose}>{back}</button>{actions}</div>
    </Dialog>
  );
}
