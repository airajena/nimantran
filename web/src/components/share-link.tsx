"use client";
import { useState } from "react";
export const whatsappLink = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;
/** Send a link by WhatsApp, or copy it. */
export function ShareLink({ path, message, primary = false }: { path: string; message: string; primary?: boolean }) {
  const [state, setState] = useState<"" | "copied" | "failed">("");
  const full = () => new URL(path, window.location.origin).href;
  const copy = async () => { try { await navigator.clipboard.writeText(full()); setState("copied"); } catch { setState("failed"); } };
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-7 gap-y-3">
        <button type="button" className={`btn ${primary ? "btn-primary" : "btn-outline"}`} onClick={() => window.open(whatsappLink(`${message} ${full()}`), "_blank", "noopener")}>Send on WhatsApp</button>
        <button type="button" className="link min-h-11 font-medium" onClick={copy}>{state === "copied" ? "Link copied" : "Copy the link"}</button>
      </div>
      <p role="status" className="hint">{state === "failed" ? `Your browser did not allow copying. The link is ${full()}` : ""}</p>
    </div>
  );
}
